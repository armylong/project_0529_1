from decimal import Decimal
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, status
from datetime import date
from app.models.budget_limit import BudgetLimit
from app.models.budget_transaction import BudgetTransaction, TransactionType
from app.models.department import Department
from app.models.budget_subject import BudgetSubject
from app.models.warning_event import WarningEvent, WarningStatus
from app.schemas.budget_transaction import BudgetOccupyRequest
from app.schemas.budget_limit import BudgetBalanceResponse
from app.core.config import settings

class BudgetService:
    def __init__(self, db: Session):
        self.db = db

    def get_budget_limit(self, department_id: int, subject_id: int, effective_date: Optional[date] = None) -> Optional[BudgetLimit]:
        query = self.db.query(BudgetLimit).filter(
            BudgetLimit.department_id == department_id,
            BudgetLimit.subject_id == subject_id,
            BudgetLimit.is_active == True
        )
        if effective_date:
            query = query.filter(BudgetLimit.effective_date <= effective_date)
        return query.first()

    def get_budget_balances(self, department_id: Optional[int] = None, subject_id: Optional[int] = None) -> List[BudgetBalanceResponse]:
        query = self.db.query(BudgetLimit).filter(BudgetLimit.is_active == True)
        
        if department_id:
            query = query.filter(BudgetLimit.department_id == department_id)
        if subject_id:
            query = query.filter(BudgetLimit.subject_id == subject_id)
        
        budget_limits = query.all()
        balances = []
        
        for bl in budget_limits:
            dept = self.db.query(Department).filter(Department.id == bl.department_id).first()
            subj = self.db.query(BudgetSubject).filter(BudgetSubject.id == bl.subject_id).first()
            
            balances.append(BudgetBalanceResponse(
                budget_limit_id=bl.id,
                department_id=bl.department_id,
                department_name=dept.name if dept else "",
                subject_id=bl.subject_id,
                subject_name=subj.name if subj else "",
                total_amount=bl.total_amount,
                used_amount=bl.used_amount,
                available_amount=bl.available_amount,
                usage_percentage=Decimal(str(round(bl.usage_percentage, 2))),
                available_percentage=Decimal(str(round(bl.available_percentage, 2))),
                is_active=bl.is_active
            ))
        
        return balances

    def occupy_budget(self, request: BudgetOccupyRequest, user_id: int) -> BudgetTransaction:
        if request.amount <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="占用金额必须大于0"
            )

        budget_limit = self.get_budget_limit(
            department_id=request.department_id,
            subject_id=request.subject_id
        )

        if not budget_limit:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="未找到对应的预算设置"
            )

        if not budget_limit.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="该预算已被禁用"
            )

        try:
            new_used = budget_limit.used_amount + request.amount
            
            if new_used > budget_limit.total_amount:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"余额不足。可用额度: {budget_limit.available_amount}, 请求金额: {request.amount}"
                )

            budget_limit.used_amount = new_used

            transaction = BudgetTransaction(
                department_id=request.department_id,
                subject_id=request.subject_id,
                amount=request.amount,
                transaction_type=TransactionType.OCCUPY,
                reference_no=request.reference_no,
                description=request.description,
                created_by=user_id
            )

            self.db.add(transaction)
            self.db.commit()
            self.db.refresh(budget_limit)

            return transaction

        except IntegrityError:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="预算占用失败，请重试"
            )

    def cancel_occupy(self, transaction_id: int, user_id: int) -> BudgetTransaction:
        original_transaction = self.db.query(BudgetTransaction).filter(
            BudgetTransaction.id == transaction_id
        ).first()

        if not original_transaction:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="未找到对应的占用记录"
            )

        if original_transaction.transaction_type != TransactionType.OCCUPY:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="只能取消占用类型的交易"
            )

        existing_cancel = self.db.query(BudgetTransaction).filter(
                BudgetTransaction.parent_id == transaction_id,
                BudgetTransaction.transaction_type == TransactionType.CANCEL
            ).first()

        if existing_cancel:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="该占用已被取消"
            )

        budget_limit = self.get_budget_limit(
            department_id=original_transaction.department_id,
            subject_id=original_transaction.subject_id
        )

        if not budget_limit:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="未找到对应的预算设置"
            )

        if budget_limit.used_amount < original_transaction.amount:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="预算余额异常，无法取消"
            )

        try:
            budget_limit.used_amount -= original_transaction.amount

            cancel_transaction = BudgetTransaction(
                department_id=original_transaction.department_id,
                subject_id=original_transaction.subject_id,
                amount=original_transaction.amount,
                transaction_type=TransactionType.CANCEL,
                reference_no=f"CANCEL-{original_transaction.id}",
                description=f"取消占用: {original_transaction.description or ''}",
                created_by=user_id,
                parent_id=original_transaction.id
            )

            self.db.add(cancel_transaction)
            self.db.commit()
            self.db.refresh(cancel_transaction)

            return cancel_transaction

        except IntegrityError:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="取消占用失败，请重试"
            )

    def scan_for_warnings(self) -> dict:
        scanned_count = 0
        generated_count = 0
        skipped_count = 0

        budget_limits = self.db.query(BudgetLimit).filter(
            BudgetLimit.is_active == True,
            BudgetLimit.total_amount > 0
        ).all()

        for bl in budget_limits:
            scanned_count += 1
            
            available_percentage = bl.available_percentage
            
            if available_percentage < settings.WARNING_THRESHOLD_PERCENTAGE:
                existing_warning = self.db.query(WarningEvent).filter(
                    WarningEvent.department_id == bl.department_id,
                    WarningEvent.subject_id == bl.subject_id,
                    WarningEvent.status == WarningStatus.PENDING
                ).first()

                if existing_warning:
                    skipped_count += 1
                    continue

                try:
                    warning = WarningEvent(
                        department_id=bl.department_id,
                        subject_id=bl.subject_id,
                        budget_limit_id=bl.id,
                        current_used=bl.used_amount,
                        total_budget=bl.total_amount,
                        usage_percentage=Decimal(str(round(bl.usage_percentage, 2))),
                        threshold_percentage=Decimal(str(settings.WARNING_THRESHOLD_PERCENTAGE)),
                        status=WarningStatus.PENDING
                    )
                    self.db.add(warning)
                    generated_count += 1
                except IntegrityError:
                    self.db.rollback()
                    skipped_count += 1
                    continue

        self.db.commit()

        return {
            "scanned_count": scanned_count,
            "generated_count": generated_count,
            "skipped_count": skipped_count,
            "message": f"扫描完成，生成 {generated_count} 条预警，跳过 {skipped_count} 条重复预警"
        }
