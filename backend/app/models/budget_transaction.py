from sqlalchemy import Column, Integer, String, DateTime, Numeric, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum

class TransactionType(str, enum.Enum):
    OCCUPY = "occupy"
    CANCEL = "cancel"
    ADJUST = "adjust"

class BudgetTransaction(Base):
    __tablename__ = "budget_transactions"

    id = Column(Integer, primary_key=True, index=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("budget_subjects.id"), nullable=False)
    amount = Column(Numeric(15, 2), nullable=False)
    transaction_type = Column(Enum(TransactionType), nullable=False)
    reference_no = Column(String(50))
    description = Column(Text)
    created_by = Column(Integer, ForeignKey("users.id"))
    parent_id = Column(Integer, ForeignKey("budget_transactions.id"))
    created_at = Column(DateTime, server_default=func.now())

    department = relationship("Department")
    subject = relationship("BudgetSubject")
    creator = relationship("User")
    parent = relationship("BudgetTransaction", remote_side=[id])
