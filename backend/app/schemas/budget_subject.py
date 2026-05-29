from pydantic import BaseModel
from typing import Optional

class BudgetSubjectCreate(BaseModel):
    name: str
    code: str
    description: Optional[str] = None

class BudgetSubjectResponse(BaseModel):
    id: int
    name: str
    code: str
    description: Optional[str]
    is_active: bool

    class Config:
        from_attributes = True
