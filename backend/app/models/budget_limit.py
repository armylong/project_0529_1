from sqlalchemy import Column, Integer, Boolean, DateTime, Date, Numeric, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class BudgetLimit(Base):
    __tablename__ = "budget_limits"

    id = Column(Integer, primary_key=True, index=True)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("budget_subjects.id", ondelete="CASCADE"), nullable=False)
    total_amount = Column(Numeric(15, 2), nullable=False, default=0.00)
    used_amount = Column(Numeric(15, 2), nullable=False, default=0.00)
    effective_date = Column(Date, nullable=False)
    expiry_date = Column(Date)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    department = relationship("Department")
    subject = relationship("BudgetSubject")

    __table_args__ = (
        UniqueConstraint('department_id', 'subject_id', 'effective_date'),
    )

    @property
    def available_amount(self):
        return self.total_amount - self.used_amount

    @property
    def usage_percentage(self):
        if self.total_amount == 0:
            return 100.00
        return (self.used_amount / self.total_amount * 100)

    @property
    def available_percentage(self):
        return 100 - self.usage_percentage
