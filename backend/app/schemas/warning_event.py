from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from decimal import Decimal
from app.models.warning_event import WarningStatus

class WarningEventResponse(BaseModel):
    id: int
    department_id: int
    department_name: Optional[str] = None
    subject_id: int
    subject_name: Optional[str] = None
    budget_limit_id: Optional[int]
    current_used: Optional[Decimal]
    total_budget: Optional[Decimal]
    usage_percentage: Optional[Decimal]
    threshold_percentage: Decimal
    status: WarningStatus
    acknowledged_by: Optional[int]
    acknowledged_at: Optional[datetime]
    resolved_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True

class WarningScanResult(BaseModel):
    scanned_count: int
    generated_count: int
    skipped_count: int
    message: str
