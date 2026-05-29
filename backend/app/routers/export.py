from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from io import StringIO
import csv
from datetime import datetime
from app.database import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, RoleType
from app.models.budget_limit import BudgetLimit
from app.models.department import Department
from app.models.budget_subject import BudgetSubject

router = APIRouter()

@router.get("/csv")
def export_budget_data_csv(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleType.ADMIN, RoleType.FINANCE))
):
    budget_limits = db.query(BudgetLimit).filter(
        BudgetLimit.is_active == True
    ).all()
    
    output = StringIO()
    writer = csv.writer(output)
    
    writer.writerow([
        '部门名称', '部门编码', '科目名称', '科目编码',
        '总预算金额', '已使用金额', '可用金额', '使用率',
        '生效日期', '过期日期', '状态'
    ])
    
    for bl in budget_limits:
        dept = db.query(Department).filter(Department.id == bl.department_id).first()
        subj = db.query(BudgetSubject).filter(BudgetSubject.id == bl.subject_id).first()
        
        available = bl.total_amount - bl.used_amount
        usage_rate = (bl.used_amount / bl.total_amount * 100) if bl.total_amount > 0 else 0
        
        writer.writerow([
            dept.name if dept else '',
            dept.code if dept else '',
            subj.name if subj else '',
            subj.code if subj else '',
            float(bl.total_amount),
            float(bl.used_amount),
            float(available),
            f"{usage_rate:.2f}%",
            str(bl.effective_date) if bl.effective_date else '',
            str(bl.expiry_date) if bl.expiry_date else '',
            '启用' if bl.is_active else '禁用'
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=budget_data_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
        }
    )
