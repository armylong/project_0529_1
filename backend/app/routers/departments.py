from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.department import Department
from app.schemas.department import DepartmentResponse

router = APIRouter()

@router.get("", response_model=List[DepartmentResponse])
def get_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    departments = db.query(Department).filter(
        Department.is_active == True
    ).order_by(Department.name).all()
    return departments
