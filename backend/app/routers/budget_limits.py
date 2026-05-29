from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, RoleType
from app.models.budget_limit import BudgetLimit
from app.models.department import Department
from app.models.budget_subject import BudgetSubject
from app.schemas.budget_limit import (
    BudgetLimitCreate, BudgetLimitResponse, BudgetBalanceResponse
)
from app.services.budget_service import BudgetService
from datetime import date

router = APIRouter()

@router.post("", response_model=BudgetLimitResponse)
def create_budget_limit(
    budget_data: BudgetLimitCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleType.ADMIN, RoleType.FINANCE))
):
    existing = db.query(BudgetLimit).filter(
        BudgetLimit.department_id == budget_data.department_id,
        BudgetLimit.subject_id == budget_data.subject_id,
        BudgetLimit.effective_date == budget_data.effective_date
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="该部门科目的预算已存在于相同生效日期"
        )
    
    budget_limit = BudgetLimit(
        department_id=budget_data.department_id,
        subject_id=budget_data.subject_id,
        total_amount=budget_data.total_amount,
        used_amount=0,
        effective_date=budget_data.effective_date,
        expiry_date=budget_data.expiry_date,
        is_active=True
    )
    
    db.add(budget_limit)
    db.commit()
    db.refresh(budget_limit)
    
    return budget_limit

@router.get("", response_model=List[BudgetLimitResponse])
def get_budget_limits(
    department_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(BudgetLimit).filter(BudgetLimit.is_active == True)
    
    if department_id:
        query = query.filter(BudgetLimit.department_id == department_id)
    if subject_id:
        query = query.filter(BudgetLimit.subject_id == subject_id)
    
    return query.all()

@router.get("/balances", response_model=List[BudgetBalanceResponse])
def get_budget_balances(
    department_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BudgetService(db)
    return service.get_budget_balances(department_id, subject_id)

@router.put("/{budget_id}", response_model=BudgetLimitResponse)
def update_budget_limit(
    budget_id: int,
    total_amount: float,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleType.ADMIN, RoleType.FINANCE))
):
    budget_limit = db.query(BudgetLimit).filter(
        BudgetLimit.id == budget_id,
        BudgetLimit.is_active == True
    ).first()
    
    if not budget_limit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="预算设置不存在"
        )
    
    if total_amount < budget_limit.used_amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"总金额不能小于已使用金额: {budget_limit.used_amount}"
        )
    
    budget_limit.total_amount = total_amount
    db.commit()
    db.refresh(budget_limit)
    
    return budget_limit
