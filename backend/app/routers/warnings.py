from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User, RoleType
from app.models.warning_event import WarningEvent, WarningStatus
from app.models.department import Department
from app.models.budget_subject import BudgetSubject
from app.schemas.warning_event import WarningEventResponse, WarningScanResult
from app.services.budget_service import BudgetService
from datetime import datetime

router = APIRouter()

@router.post("/scan", response_model=WarningScanResult)
def scan_for_warnings(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleType.ADMIN, RoleType.FINANCE))
):
    service = BudgetService(db)
    result = service.scan_for_warnings()
    return WarningScanResult(**result)

@router.get("", response_model=List[WarningEventResponse])
def get_warnings(
    status: Optional[WarningStatus] = None,
    department_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(WarningEvent)
    
    if status:
        query = query.filter(WarningEvent.status == status)
    if department_id:
        query = query.filter(WarningEvent.department_id == department_id)
    if subject_id:
        query = query.filter(WarningEvent.subject_id == subject_id)
    
    warnings = query.order_by(WarningEvent.created_at.desc()).all()
    
    result = []
    for w in warnings:
        dept = db.query(Department).filter(Department.id == w.department_id).first()
        subj = db.query(BudgetSubject).filter(BudgetSubject.id == w.subject_id).first()
        
        result.append(WarningEventResponse(
            id=w.id,
            department_id=w.department_id,
            department_name=dept.name if dept else None,
            subject_id=w.subject_id,
            subject_name=subj.name if subj else None,
            budget_limit_id=w.budget_limit_id,
            current_used=w.current_used,
            total_budget=w.total_budget,
            usage_percentage=w.usage_percentage,
            threshold_percentage=w.threshold_percentage,
            status=w.status,
            acknowledged_by=w.acknowledged_by,
            acknowledged_at=w.acknowledged_at,
            resolved_at=w.resolved_at,
            created_at=w.created_at
        ))
    
    return result

@router.put("/{warning_id}/acknowledge", response_model=WarningEventResponse)
def acknowledge_warning(
    warning_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleType.ADMIN, RoleType.FINANCE))
):
    warning = db.query(WarningEvent).filter(
        WarningEvent.id == warning_id
    ).first()
    
    if not warning:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="预警事件不存在"
        )
    
    if warning.status != WarningStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="只有待处理的预警可以确认"
        )
    
    warning.status = WarningStatus.ACKNOWLEDGED
    warning.acknowledged_by = current_user.id
    warning.acknowledged_at = datetime.utcnow()
    
    db.commit()
    db.refresh(warning)
    
    dept = db.query(Department).filter(Department.id == warning.department_id).first()
    subj = db.query(BudgetSubject).filter(BudgetSubject.id == warning.subject_id).first()
    
    return WarningEventResponse(
        id=warning.id,
        department_id=warning.department_id,
        department_name=dept.name if dept else None,
        subject_id=warning.subject_id,
        subject_name=subj.name if subj else None,
        budget_limit_id=warning.budget_limit_id,
        current_used=warning.current_used,
        total_budget=warning.total_budget,
        usage_percentage=warning.usage_percentage,
        threshold_percentage=warning.threshold_percentage,
        status=warning.status,
        acknowledged_by=warning.acknowledged_by,
        acknowledged_at=warning.acknowledged_at,
        resolved_at=warning.resolved_at,
        created_at=warning.created_at
    )

@router.put("/{warning_id}/resolve", response_model=WarningEventResponse)
def resolve_warning(
    warning_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleType.ADMIN, RoleType.FINANCE))
):
    warning = db.query(WarningEvent).filter(
        WarningEvent.id == warning_id
    ).first()
    
    if not warning:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="预警事件不存在"
        )
    
    if warning.status == WarningStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="该预警已被处理"
        )
    
    warning.status = WarningStatus.RESOLVED
    warning.resolved_at = datetime.utcnow()
    
    db.commit()
    db.refresh(warning)
    
    dept = db.query(Department).filter(Department.id == warning.department_id).first()
    subj = db.query(BudgetSubject).filter(BudgetSubject.id == warning.subject_id).first()
    
    return WarningEventResponse(
        id=warning.id,
        department_id=warning.department_id,
        department_name=dept.name if dept else None,
        subject_id=warning.subject_id,
        subject_name=subj.name if subj else None,
        budget_limit_id=warning.budget_limit_id,
        current_used=warning.current_used,
        total_budget=warning.total_budget,
        usage_percentage=warning.usage_percentage,
        threshold_percentage=warning.threshold_percentage,
        status=warning.status,
        acknowledged_by=warning.acknowledged_by,
        acknowledged_at=warning.acknowledged_at,
        resolved_at=warning.resolved_at,
        created_at=warning.created_at
    )
