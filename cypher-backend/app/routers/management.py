from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Staff, TriageRole, TriagePermission
from app.models.triage import Triage_Team, Triage
from app.models.report import Report_Comment
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.models.meta import Audit_Log
from app.services import triage_service

router = APIRouter(prefix="/management", tags=["Management"])

# ── Schemas ──────────────────────────────────────────────────────────────────

class TeamCreate(BaseModel):
    team_name: str

class TeamUpdate(BaseModel):
    team_name: str

class TeamResponse(BaseModel):
    team_id: str
    team_name: str
    is_active: bool
    member_count: int
    active_count: int
    leader_name: Optional[str] = None

class StaffHierarchyUpdate(BaseModel):
    team_id: Optional[str] = None
    role: Optional[TriageRole] = None
    permission_level: Optional[TriagePermission] = None

class PermissionUpdate(BaseModel):
    permission_level: TriagePermission

# ── Guards ───────────────────────────────────────────────────────────────────

def _require_admin(user: User):
    if user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Access denied: Admin only")

def _require_leader(user: User, db: Session):
    if user.user_type == UserType.ADMIN:
        return
    staff = db.query(Staff).filter(Staff.user_id == user.user_id).first()
    if not staff or staff.role != TriageRole.LEADER:
        raise HTTPException(403, "Access denied: Team Leader only")
    return staff

# ── Admin: Team Management ────────────────────────────────────────────────────

@router.get("/teams", response_model=List[TeamResponse])
def list_teams(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.user_type == UserType.ADMIN:
        teams = db.query(Triage_Team).all()
    else:
        staff = _require_leader(current_user, db)
        teams = db.query(Triage_Team).filter(Triage_Team.triage_team_id == staff.team_id).all() if staff.team_id else []
        
    result = []
    for t in teams:
        count = db.query(Staff).filter(Staff.team_id == t.triage_team_id).count()
        active = db.query(Staff).filter(Staff.team_id == t.triage_team_id, Staff.is_active == True).count()
        leader = db.query(Staff, User).join(User, Staff.user_id == User.user_id)\
                   .filter(Staff.team_id == t.triage_team_id, Staff.role == TriageRole.LEADER).first()
        
        result.append({
            "team_id": bin_to_uuid(t.triage_team_id),
            "team_name": t.team_name,
            "is_active": t.is_active,
            "member_count": count,
            "active_count": active,
            "leader_name": leader[1].full_name if leader else None
        })
    return result

@router.post("/teams")
def create_team(body: TeamCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_admin(current_user)
    new_team = Triage_Team(team_name=body.team_name)
    db.add(new_team)
    db.commit()
    db.refresh(new_team)
    
    write_audit(db, "TEAM_CREATED", bin_to_uuid(current_user.user_id), "triage_team", bin_to_uuid(new_team.triage_team_id))
    return {"message": "Team created", "team_id": bin_to_uuid(new_team.triage_team_id)}

@router.patch("/teams/{team_id}")
def update_team(team_id: str, body: TeamUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_admin(current_user)
    team = db.query(Triage_Team).filter(Triage_Team.triage_team_id == uuid_to_bin(team_id)).first()
    if not team:
        raise HTTPException(404, "Team not found")
    
    team.team_name = body.team_name
    db.commit()
    return {"message": "Team updated"}

@router.delete("/teams/{team_id}")
def delete_team(team_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_admin(current_user)
    team_bin = uuid_to_bin(team_id)
    team = db.query(Triage_Team).filter(Triage_Team.triage_team_id == team_bin).first()
    if not team:
        raise HTTPException(404, "Team not found")
    
    # Unassign all staff members and reset their roles to MEMBER
    db.query(Staff).filter(Staff.team_id == team_bin).update({
        Staff.team_id: None,
        Staff.role: TriageRole.MEMBER
    })
    
    # Unassign from any triage records
    db.query(Triage).filter(Triage.triage_team_id == team_bin).update({
        Triage.triage_team_id: None
    })
    
    # Unassign from any report comments
    db.query(Report_Comment).filter(Report_Comment.triage_team_id == team_bin).update({
        Report_Comment.triage_team_id: None
    })
    
    db.delete(team)
    db.commit()
    
    write_audit(db, "TEAM_DELETED", bin_to_uuid(current_user.user_id), "triage_team", team_id)
    return {"message": "Team deleted and members unassigned"}

@router.get("/staff")
def list_staff_hierarchy(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_admin(current_user)
    staff_members = db.query(Staff, User).join(User, Staff.user_id == User.user_id).all()
    
    return [
        {
            "staff_id": bin_to_uuid(s.staff_id),
            "full_name": u.full_name,
            "username": u.username,
            "email": u.email,
            "team_id": bin_to_uuid(s.team_id) if s.team_id else None,
            "role": s.role,
            "permission_level": s.permission_level,
            "is_active": s.is_active,
            "current_load": s.current_load,
            "total_reviewed": s.total_reviewed
        }
        for s, u in staff_members
    ]

@router.patch("/staff/{staff_id}/hierarchy")
def update_staff_hierarchy(
    staff_id: str, 
    body: StaffHierarchyUpdate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    _require_admin(current_user)
    staff = db.query(Staff).filter(Staff.staff_id == uuid_to_bin(staff_id)).first()
    if not staff:
        raise HTTPException(404, "Staff not found")
    
    if body.team_id is not None:
        staff.team_id = uuid_to_bin(body.team_id) if body.team_id else None
    if body.role:
        staff.role = body.role
    if body.permission_level:
        staff.permission_level = body.permission_level
        
    db.commit()
    return {"message": "Staff hierarchy updated"}

# ── Leader: Member Permissions ────────────────────────────────────────────────

@router.patch("/members/{staff_id}/permissions")
def leader_update_permissions(
    staff_id: str, 
    body: PermissionUpdate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    leader = _require_leader(current_user, db)
    
    member_staff = db.query(Staff).filter(Staff.staff_id == uuid_to_bin(staff_id)).first()
    if not member_staff:
        raise HTTPException(404, "Member not found")
    
    # Check if member is in the same team as the leader
    if current_user.user_type != UserType.ADMIN:
        if member_staff.team_id != leader.team_id:
            raise HTTPException(403, "You can only manage permissions for your own team members")
            
    member_staff.permission_level = body.permission_level
    db.commit()
    
    return {"message": "Member permissions updated"}


@router.get("/teams/{team_id}/performance")
def get_team_performance(team_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.user_type != UserType.ADMIN:
        staff = _require_leader(current_user, db)
        if staff.team_id != uuid_to_bin(team_id):
            raise HTTPException(403, "Access denied")
    return triage_service.get_team_performance_metrics(db, uuid_to_bin(team_id))


@router.get("/audit-logs")
def list_audit_logs(
    staff_id: Optional[str] = Query(None),
    team_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.user_type != UserType.ADMIN:
        staff = _require_leader(current_user, db)
        if staff.team_id != uuid_to_bin(team_id):
            raise HTTPException(403, "Access denied")
            
    query = db.query(Audit_Log)
    
    if staff_id:
        staff_rec = db.query(Staff).filter(Staff.staff_id == uuid_to_bin(staff_id)).first()
        if staff_rec:
            query = query.filter(Audit_Log.user_id == staff_rec.user_id)
            
    if team_id:
        team_members = db.query(Staff.user_id).filter(Staff.team_id == uuid_to_bin(team_id)).all()
        user_ids = [m[0] for m in team_members]
        query = query.filter(Audit_Log.user_id.in_(user_ids))
        
    total = query.count()
    logs = query.order_by(Audit_Log.timestamp.desc()).offset((page - 1) * page_size).limit(page_size).all()
    
    return {
        "items": [
            {
                "log_id": bin_to_uuid(l.log_id),
                "action": l.action,
                "user_id": bin_to_uuid(l.user_id) if l.user_id else None,
                "target": l.target_entity,
                "target_id": bin_to_uuid(l.target_entity_id) if l.target_entity_id else None,
                "timestamp": l.timestamp.isoformat(),
                "payload": l.new_payload
            } for l in logs
        ],
        "total": total
    }
