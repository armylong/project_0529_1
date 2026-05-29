from pydantic import BaseModel
from typing import Optional
from datetime import date
from decimal import Decimal

class BudgetLimitCreate(BaseModel):
    department_id: int
    subject_id: int
    total_amount: Decimal
    effective_date: date
    expiry_date: Optional[date] = None

class BudgetLimitUpdate(BaseModel):
    total_amount: Optional[Decimal] = None
    effective_date: Optional[date] = None
    expiry_date: Optional[date] = None
    is_active: Optional[bool] = None

class BudgetLimitResponse(BaseModel):
    id: int
    department_id: int
    subject_id: int
    total_amount: Decimal
    used_amount: Decimal
    effective_date: date
    expiry_date: Optional[date]
    is_active: bool

    class Config:
        from_attributes = True

class BudgetBalanceResponse(BaseModel):
    budget_limit_id: int
    department_id: int
    department_name: str
    subject_id: int
    subject_name: str
    total_amount: Decimal
    used_amount: Decimal
    available_amount: Decimal
    usage_percentage: Decimal
    available_percentage: Decimal
    is_active: bool

    class Config:
        from_attributes = True
