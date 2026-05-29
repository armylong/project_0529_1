from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.budget_subject import BudgetSubject
from app.schemas.budget_subject import BudgetSubjectResponse

router = APIRouter()

@router.get("", response_model=List[BudgetSubjectResponse])
def get_budget_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subjects = db.query(BudgetSubject).filter(
        BudgetSubject.is_active == True
    ).order_by(BudgetSubject.name).all()
    return subjects
