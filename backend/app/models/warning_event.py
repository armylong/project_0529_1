from sqlalchemy import Column, Integer, Boolean, DateTime, Numeric, ForeignKey, Enum, CheckConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum

class WarningStatus(str, enum.Enum):
    PENDING = "pending"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"

class WarningEvent(Base):
    __tablename__ = "warning_events"

    id = Column(Integer, primary_key=True, index=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("budget_subjects.id"), nullable=False)
    budget_limit_id = Column(Integer, ForeignKey("budget_limits.id"))
    current_used = Column(Numeric(15, 2))
    total_budget = Column(Numeric(15, 2))
    usage_percentage = Column(Numeric(5, 2))
    threshold_percentage = Column(Numeric(5, 2), default=20.00)
    status = Column(Enum(WarningStatus), default=WarningStatus.PENDING)
    acknowledged_by = Column(Integer, ForeignKey("users.id"))
    acknowledged_at = Column(DateTime)
    resolved_at = Column(DateTime)
    created_at = Column(DateTime, server_default=func.now())

    department = relationship("Department")
    subject = relationship("BudgetSubject")
    budget_limit = relationship("BudgetLimit")
    acknowledged_by_user = relationship("User")
