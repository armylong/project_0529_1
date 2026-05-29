from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Path
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, RoleType
from app.models.budget_transaction import BudgetTransaction, TransactionType
from app.models.department import Department
from app.models.budget_subject import BudgetSubject
from app.schemas.budget_transaction import (
    BudgetTransactionResponse, BudgetOccupyRequest
)
from app.services.budget_service import BudgetService

router = APIRouter()

@router.post("/occupy", response_model=BudgetTransactionResponse)
def occupy_budget(
    request: BudgetOccupyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleType.ADMIN, RoleType.FINANCE, RoleType.BUSINESS_USER))
):
    service = BudgetService(db)
    transaction = service.occupy_budget(request, current_user.id)
    
    dept = db.query(Department).filter(Department.id == transaction.department_id).first()
    subj = db.query(BudgetSubject).filter(BudgetSubject.id == transaction.subject_id).first()
    creator = db.query(User).filter(User.id == transaction.created_by).first()
    
    return BudgetTransactionResponse(
        id=transaction.id,
        department_id=transaction.department_id,
        department_name=dept.name if dept else None,
        subject_id=transaction.subject_id,
        subject_name=subj.name if subj else None,
        amount=transaction.amount,
        transaction_type=transaction.transaction_type,
        reference_no=transaction.reference_no,
        description=transaction.description,
        created_by=transaction.created_by,
        creator_name=creator.full_name if creator else None,
        parent_id=transaction.parent_id,
        created_at=transaction.created_at
    )

@router.post("/cancel/{transaction_id}", response_model=BudgetTransactionResponse)
def cancel_occupy(
    transaction_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleType.ADMIN, RoleType.FINANCE, RoleType.BUSINESS_USER))
):
    service = BudgetService(db)
    transaction = service.cancel_occupy(transaction_id, current_user.id)
    
    dept = db.query(Department).filter(Department.id == transaction.department_id).first()
    subj = db.query(BudgetSubject).filter(BudgetSubject.id == transaction.subject_id).first()
    creator = db.query(User).filter(User.id == transaction.created_by).first()
    
    return BudgetTransactionResponse(
        id=transaction.id,
        department_id=transaction.department_id,
        department_name=dept.name if dept else None,
        subject_id=transaction.subject_id,
        subject_name=subj.name if subj else None,
        amount=transaction.amount,
        transaction_type=transaction.transaction_type,
        reference_no=transaction.reference_no,
        description=transaction.description,
        created_by=transaction.created_by,
        creator_name=creator.full_name if creator else None,
        parent_id=transaction.parent_id,
        created_at=transaction.created_at
    )

@router.get("", response_model=List[BudgetTransactionResponse])
def get_budget_transactions(
    department_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    transaction_type: Optional[TransactionType] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(BudgetTransaction)
    
    if department_id:
        query = query.filter(BudgetTransaction.department_id == department_id)
    if subject_id:
        query = query.filter(BudgetTransaction.subject_id == subject_id)
    if transaction_type:
        query = query.filter(BudgetTransaction.transaction_type == transaction_type)
    
    transactions = query.order_by(BudgetTransaction.created_at.desc()).all()
    
    result = []
    for t in transactions:
        dept = db.query(Department).filter(Department.id == t.department_id).first()
        subj = db.query(BudgetSubject).filter(BudgetSubject.id == t.subject_id).first()
        creator = db.query(User).filter(User.id == t.created_by).first()
        
        result.append(BudgetTransactionResponse(
            id=t.id,
            department_id=t.department_id,
            department_name=dept.name if dept else None,
            subject_id=t.subject_id,
            subject_name=subj.name if subj else None,
            amount=t.amount,
            transaction_type=t.transaction_type,
            reference_no=t.reference_no,
            description=t.description,
            created_by=t.created_by,
            creator_name=creator.full_name if creator else None,
            parent_id=t.parent_id,
            created_at=t.created_at
        ))
    
    return result
