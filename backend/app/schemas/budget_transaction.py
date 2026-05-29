from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from decimal import Decimal
from app.models.budget_transaction import TransactionType

class BudgetOccupyRequest(BaseModel):
    department_id: int
    subject_id: int
    amount: Decimal
    description: Optional[str] = None
    reference_no: Optional[str] = None

class BudgetTransactionCreate(BaseModel):
    department_id: int
    subject_id: int
    amount: Decimal
    transaction_type: TransactionType
    description: Optional[str] = None
    reference_no: Optional[str] = None

class BudgetTransactionResponse(BaseModel):
    id: int
    department_id: int
    department_name: Optional[str] = None
    subject_id: int
    subject_name: Optional[str] = None
    amount: Decimal
    transaction_type: TransactionType
    reference_no: Optional[str]
    description: Optional[str]
    created_by: Optional[int]
    creator_name: Optional[str] = None
    parent_id: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True
