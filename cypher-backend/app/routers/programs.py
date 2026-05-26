import secrets
from datetime import datetime, timezone, date, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import String, cast, or_
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr

from app.database import get_db
from app.dependencies import get_current_user, get_optional_user
from app.models.user import User, UserType
from app.models.program import (
    Program, Program_Setting, Program_Reward_Config, Scope,
    ProgramStatus, ProgramVisibility, ProgramInvitation
)
from app.models.vpn import VPNMode
from app.models.org import Organization, Organization_Member, InvitationStatus, OrgVerifiedStatus
from app.models.application import Program_Researcher, ProgramResearcherStatus
from app.services.researcher_readiness import raise_if_researcher_not_ready
from app.utils.search import fuzzy_filter_items
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.services.vpn_service import revoke_access

router = APIRouter(prefix="/programs", tags=["Programs"])


class ScopeRequest(BaseModel):
    asset_identifier: str
    asset_type: str = "URL"
    instruction_notes: Optional[str] = None
    is_in_scope: bool = True


class RewardConfigRequest(BaseModel):
    low_bounty_min: float = 0
    low_bounty_max: float = 0
    medium_bounty_min: float = 0
    medium_bounty_max: float = 0
    high_bounty_min: float = 0
    high_bounty_max: float = 0
    critical_bounty_min: float = 0
    critical_bounty_max: float = 0


class ProgramSettingRequest(BaseModel):
    reward_range: Optional[str] = None
    disclosure_policy: Optional[str] = None
    testing_limitation: Optional[str] = None
    allow_duplicates: bool = False
    allow_public_disclosure: bool = False
    safe_harbor: bool = True
    max_submissions_per_researcher: Optional[int] = None
    sla_initial_response_days: Optional[int] = None
    sla_resolution_days: Optional[int] = None


class CreateProgramRequest(BaseModel):
    title: str
    description: Optional[str] = None
    program_type: str = "WEB"
    tags: List[str] = []
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    visibility: ProgramVisibility = ProgramVisibility.PUBLIC
    setting: Optional[ProgramSettingRequest] = None
    reward_config: Optional[RewardConfigRequest] = None
    template_id: Optional[str] = None
    vpn_enabled: bool = False
    vpn_mode: VPNMode = VPNMode.NONE
    vpn_required_for_submission: bool = False
    vpn_monthly_cost: Optional[float] = None
    vpn_session_limit: Optional[int] = None
    vpn_notes: Optional[str] = None


class UpdateProgramRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    program_type: Optional[str] = None
    tags: Optional[List[str]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    visibility: Optional[ProgramVisibility] = None
    setting: Optional[ProgramSettingRequest] = None
    reward_config: Optional[RewardConfigRequest] = None
    vpn_enabled: Optional[bool] = None
    vpn_mode: Optional[VPNMode] = None
    vpn_required_for_submission: Optional[bool] = None
    vpn_monthly_cost: Optional[float] = None
    vpn_session_limit: Optional[int] = None
    vpn_notes: Optional[str] = None


class ProgramStatusRequest(BaseModel):
    status: ProgramStatus


def _get_user_org(db: Session, user_id: bytes) -> Optional[Organization]:
    """Get the organization of an ORG_MEMBER (first active membership)."""
    member = db.query(Organization_Member).filter(
        Organization_Member.user_id == user_id,
        Organization_Member.is_active == True,
    ).first()
    if not member:
        return None
    return db.query(Organization).filter(
        Organization.organization_id == member.organization_id
    ).first()


def _get_user_orgs(db: Session, user_id: bytes) -> List[Organization]:
    """Get all organizations of an ORG_MEMBER."""
    memberships = db.query(Organization_Member).filter(
        Organization_Member.user_id == user_id,
        Organization_Member.is_active == True,
    ).all()
    if not memberships:
        return []
    org_ids = [m.organization_id for m in memberships]
    return db.query(Organization).filter(
        Organization.organization_id.in_(org_ids)
    ).all()


def _program_to_dict(program: Program, include_setting=True, include_rewards=True) -> dict:
    d = {
        "program_id": bin_to_uuid(program.program_id),
        "organization_id": bin_to_uuid(program.organization_id),
        "title": program.title,
        "description": program.description,
        "program_type": program.program_type,
        "tags": program.tags or [],
        "start_date": str(program.start_date) if program.start_date else None,
        "end_date": str(program.end_date) if program.end_date else None,
        "status": program.status,
        "visibility": program.visibility,
        "created_at": program.created_at,
        "updated_at": program.updated_at,
        "vpn_enabled": program.vpn_enabled,
        "vpn_mode": program.vpn_mode.value if program.vpn_mode else "NONE",
        "vpn_required_for_submission": program.vpn_required_for_submission,
        "vpn_monthly_cost": float(program.vpn_monthly_cost) if program.vpn_monthly_cost is not None else None,
        "vpn_session_limit": program.vpn_session_limit,
        "vpn_notes": program.vpn_notes,
    }
    return d


def _enrich_program_card(db: Session, program: Program) -> dict:
    d = _program_to_dict(program)
    rc = db.query(Program_Reward_Config).filter(Program_Reward_Config.program_id == program.program_id).first()
    d["max_bounty"] = float(rc.critical_bounty_max) if rc else None
    d["min_bounty"] = float(rc.low_bounty_min) if rc else None
    if rc:
        all_maxes = [
            float(rc.low_bounty_max or 0),
            float(rc.medium_bounty_max or 0),
            float(rc.high_bounty_max or 0),
            float(rc.critical_bounty_max or 0),
        ]
        all_mins = [
            float(rc.low_bounty_min or 0),
            float(rc.medium_bounty_min or 0),
            float(rc.high_bounty_min or 0),
            float(rc.critical_bounty_min or 0),
        ]
        d["bounty_range_min"] = min(m for m in all_mins if m > 0) if any(m > 0 for m in all_mins) else 0
        d["bounty_range_max"] = max(all_maxes)
    else:
        d["bounty_range_min"] = None
        d["bounty_range_max"] = None
    d["researcher_count"] = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == program.program_id,
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).count()
    return d


@router.post("", status_code=201)
def create_program(
    body: CreateProgramRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only ORG_MEMBER users can create programs")

    org = _get_user_org(db, current_user.user_id)
    if not org:
        raise HTTPException(400, "You must belong to an organization to create a program")

    if org.verified_status != OrgVerifiedStatus.VERIFIED:
        raise HTTPException(403, "Organization must be verified before it can create program(s)")

    program = Program(
        program_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        title=body.title,
        description=body.description,
        program_type=body.program_type,
        tags=body.tags,
        start_date=body.start_date,
        end_date=body.end_date,
        visibility=body.visibility,
        status=ProgramStatus.DRAFT,
        vpn_enabled=body.vpn_mode != VPNMode.NONE,
        vpn_mode=body.vpn_mode,
        vpn_required_for_submission=body.vpn_required_for_submission,
        vpn_monthly_cost=body.vpn_monthly_cost,
        vpn_session_limit=body.vpn_session_limit,
        vpn_notes=body.vpn_notes,
    )
    db.add(program)
    db.flush()

    s = body.setting or ProgramSettingRequest()
    # If template_id provided, pre-fill from template data
    if body.template_id:
        import json, os
        tpl_path = os.path.join(os.path.dirname(__file__), "..", "data", "program_templates.json")
        try:
            with open(tpl_path) as f:
                templates = json.load(f)
            tpl = next((t for t in templates if t["id"] == body.template_id), None)
            if tpl and tpl.get("setting"):
                for k, v in tpl["setting"].items():
                    if getattr(s, k, None) is None:
                        setattr(s, k, v)
        except Exception:
            pass
    setting = Program_Setting(
        setting_id=generate_uuid_bin(),
        program_id=program.program_id,
        reward_range=s.reward_range,
        disclosure_policy=s.disclosure_policy,
        testing_limitation=s.testing_limitation,
        allow_duplicates=s.allow_duplicates,
        allow_public_disclosure=s.allow_public_disclosure,
        safe_harbor=s.safe_harbor,
        max_submissions_per_researcher=s.max_submissions_per_researcher,
        sla_initial_response_days=s.sla_initial_response_days,
        sla_resolution_days=s.sla_resolution_days,
    )
    db.add(setting)

    r = body.reward_config or RewardConfigRequest()
    reward = Program_Reward_Config(
        config_id=generate_uuid_bin(),
        program_id=program.program_id,
        low_bounty_min=r.low_bounty_min, low_bounty_max=r.low_bounty_max,
        medium_bounty_min=r.medium_bounty_min, medium_bounty_max=r.medium_bounty_max,
        high_bounty_min=r.high_bounty_min, high_bounty_max=r.high_bounty_max,
        critical_bounty_min=r.critical_bounty_min, critical_bounty_max=r.critical_bounty_max,
    )
    db.add(reward)
    db.commit()

    program_uuid = bin_to_uuid(program.program_id)
    write_audit(db, action="PROGRAM_CREATED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="program", target_entity_id=program_uuid,
                new_payload={"title": body.title})
    db.commit()
    return {"message": "Program created", "program_id": program_uuid}


@router.get("")
def list_programs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[ProgramStatus] = None,
    visibility: Optional[ProgramVisibility] = None,
    program_type: Optional[str] = None,
    search: Optional[str] = None,
    min_bounty: Optional[float] = None,
    max_bounty: Optional[float] = None,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    query = db.query(Program)

    # Researchers and public only see PUBLISHED public programs + private ones they're invited to
    if not current_user or current_user.user_type == UserType.RESEARCHER:
        from app.models.user import Researcher as ResearcherModel
        public_filter = (
            (Program.status == ProgramStatus.PUBLISHED) &
            (Program.visibility == ProgramVisibility.PUBLIC)
        )
        if current_user and current_user.user_type == UserType.RESEARCHER:
            researcher = db.query(ResearcherModel).filter(
                ResearcherModel.user_id == current_user.user_id
            ).first()
            if researcher:
                invited_program_ids = [
                    inv.program_id for inv in db.query(ProgramInvitation).filter(
                        ProgramInvitation.invited_researcher_id == researcher.researcher_id,
                        ProgramInvitation.status.in_([InvitationStatus.PENDING, InvitationStatus.ACCEPTED]),
                    ).all()
                ]
                if invited_program_ids:
                    query = query.filter(
                        or_(public_filter, Program.program_id.in_(invited_program_ids))
                    )
                else:
                    query = query.filter(public_filter)
            else:
                query = query.filter(public_filter)
        else:
            query = query.filter(public_filter)
    elif current_user.user_type == UserType.ORG_MEMBER:
        orgs = _get_user_orgs(db, current_user.user_id)
        import logging
        logger = logging.getLogger(__name__)
        logger.info(f"[DEBUG] list_programs for ORG_MEMBER: user_id={current_user.user_id}, found_orgs={len(orgs)}")
        if orgs:
            org_ids = [org.organization_id for org in orgs]
            query = query.filter(Program.organization_id.in_(org_ids))
        else:
            # Prevent org members without an active org from seeing all programs
            query = query.filter(Program.organization_id == uuid_to_bin('00000000-0000-0000-0000-000000000000'))
    
    if status:
        query = query.filter(Program.status == status)
    if visibility:
        query = query.filter(Program.visibility == visibility)
    if program_type:
        query = query.filter(Program.program_type == program_type)
    if search:
        query = query.filter(or_(
            Program.title.ilike(f"%{search}%"),
            Program.description.ilike(f"%{search}%"),
            cast(Program.tags, String).ilike(f"%{search}%"),
            Program.program_type.ilike(f"%{search}%"),
        ))
    if min_bounty is not None or max_bounty is not None:
        query = query.join(Program_Reward_Config, Program_Reward_Config.program_id == Program.program_id)
        if min_bounty is not None:
            query = query.filter(Program_Reward_Config.critical_bounty_max >= min_bounty)
        if max_bounty is not None:
            query = query.filter(Program_Reward_Config.low_bounty_min <= max_bounty)

    if search:
        matched_programs = fuzzy_filter_items(
            query.order_by(Program.created_at.desc()).all(),
            search,
            lambda program: [
                program.title,
                program.description,
                program.program_type,
                program.tags,
                program.visibility,
                program.status,
            ],
        )
        total = len(matched_programs)
        programs = matched_programs[(page - 1) * page_size: page * page_size]
    else:
        total = query.count()
        programs = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [_enrich_program_card(db, p) for p in programs],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


# ── C5: Program Creation Templates ────────────────────────────────────────────
@router.get("/templates")
def get_program_templates(
    current_user: User = Depends(get_current_user),
):
    """Return available program creation templates from data/program_templates.json."""
    import json, os
    templates_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "data", "program_templates.json"
    )
    try:
        with open(templates_path) as f:
            templates = json.load(f)
    except FileNotFoundError:
        templates = []
    return {"templates": templates}


# ── C2: Researcher Skill-Match Recommendations ────────────────────────────────
@router.get("/recommended")
def get_recommended_programs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Top 10 programs recommended for the researcher based on skill/vulnerability overlap."""
    from app.models.user import Researcher
    from app.models.application import ProgramResearcherStatus

    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

    researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")

    researcher_skills = set(researcher.skills_json or [])
    researcher_vuln_types = set(researcher.vulnerability_types or [])

    # Exclude already-joined programs
    joined_prog_ids = [
        pr.program_id
        for pr in db.query(Program_Researcher).filter(
            Program_Researcher.researcher_id == researcher.researcher_id,
            Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
        ).all()
    ]

    q = db.query(Program).filter(Program.status == ProgramStatus.PUBLISHED)
    if joined_prog_ids:
        q = q.filter(Program.program_id.notin_(joined_prog_ids))

    if not (researcher_skills or researcher_vuln_types):
        programs = q.order_by(Program.created_at.desc()).limit(10).all()
        return {
            "programs": [
                {
                    **_enrich_program_card(db, p),
                    "match_score": 0,
                    "matched_skills": [],
                }
                for p in programs
            ]
        }

    programs = q.limit(100).all()
    scored = []
    for prog in programs:
        prog_text = f"{prog.title or ''} {prog.description or ''}".lower()
        prog_tags = [t.lower() for t in (prog.tags or [])]
        score = 0
        matched = []
        for skill in researcher_skills:
            s_low = str(skill).lower()
            if s_low in prog_text or s_low in prog_tags:
                score += 3 if s_low in prog_tags else 2 # Tags are higher weight
                matched.append(skill)
        for vuln in researcher_vuln_types:
            v_low = str(vuln).lower()
            if v_low in prog_text or v_low in prog_tags:
                score += 4 if v_low in prog_tags else 3 # Tags are higher weight
                matched.append(vuln)
        if score > 0:
            card = _enrich_program_card(db, prog)
            scored.append({
                **card,
                "match_score": score,
                "matched_skills": list(set(matched))[:5],
            })

    scored.sort(key=lambda x: x["match_score"], reverse=True)
    return {"programs": scored[:10]}


@router.get("/{program_id}")
def get_program(
    program_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    result = _program_to_dict(program)

    # Fetch settings and rewards
    setting = db.query(Program_Setting).filter(Program_Setting.program_id == program.program_id).first()
    reward = db.query(Program_Reward_Config).filter(Program_Reward_Config.program_id == program.program_id).first()

    if setting:
        result["setting"] = {
            "reward_range": setting.reward_range,
            "disclosure_policy": setting.disclosure_policy,
            "testing_limitation": setting.testing_limitation,
            "allow_duplicates": setting.allow_duplicates,
            "allow_public_disclosure": setting.allow_public_disclosure,
            "safe_harbor": setting.safe_harbor,
            "max_submissions_per_researcher": setting.max_submissions_per_researcher,
            "sla_initial_response_days": setting.sla_initial_response_days,
            "sla_resolution_days": setting.sla_resolution_days,
        }
    if reward:
        result["reward_config"] = {
            "low": [str(reward.low_bounty_min), str(reward.low_bounty_max)],
            "medium": [str(reward.medium_bounty_min), str(reward.medium_bounty_max)],
            "high": [str(reward.high_bounty_min), str(reward.high_bounty_max)],
            "critical": [str(reward.critical_bounty_min), str(reward.critical_bounty_max)],
        }

    return result


@router.patch("/{program_id}")
def update_program(
    program_id: str,
    body: UpdateProgramRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    org = _get_user_org(db, current_user.user_id)
    if current_user.user_type != UserType.ADMIN:
        if not org or org.organization_id != program.organization_id:
            raise HTTPException(403, "Access denied")

    if body.title: program.title = body.title
    if body.description is not None: program.description = body.description
    if body.program_type is not None: program.program_type = body.program_type
    if body.tags is not None: program.tags = body.tags
    if body.start_date is not None: program.start_date = body.start_date
    if body.end_date is not None: program.end_date = body.end_date
    if body.visibility: program.visibility = body.visibility
    if body.vpn_mode is not None:
        program.vpn_mode = body.vpn_mode
        program.vpn_enabled = body.vpn_mode != VPNMode.NONE
    elif body.vpn_enabled is not None:
        program.vpn_enabled = body.vpn_enabled
    if body.vpn_required_for_submission is not None:
        program.vpn_required_for_submission = body.vpn_required_for_submission
    if body.vpn_monthly_cost is not None:
        program.vpn_monthly_cost = body.vpn_monthly_cost
    if body.vpn_session_limit is not None:
        program.vpn_session_limit = body.vpn_session_limit
    if body.vpn_notes is not None:
        program.vpn_notes = body.vpn_notes
    program.updated_at = datetime.now(timezone.utc)

    if body.setting:
        s = db.query(Program_Setting).filter(Program_Setting.program_id == program.program_id).first()
        if s:
            if body.setting.reward_range is not None: s.reward_range = body.setting.reward_range
            if body.setting.disclosure_policy is not None: s.disclosure_policy = body.setting.disclosure_policy
            if body.setting.testing_limitation is not None: s.testing_limitation = body.setting.testing_limitation
            s.allow_duplicates = body.setting.allow_duplicates
            s.allow_public_disclosure = body.setting.allow_public_disclosure
            s.safe_harbor = body.setting.safe_harbor
            if body.setting.max_submissions_per_researcher is not None: s.max_submissions_per_researcher = body.setting.max_submissions_per_researcher
            if body.setting.sla_initial_response_days is not None: s.sla_initial_response_days = body.setting.sla_initial_response_days
            if body.setting.sla_resolution_days is not None: s.sla_resolution_days = body.setting.sla_resolution_days

    if body.reward_config:
        if program.status != ProgramStatus.DRAFT:
            raise HTTPException(400, "Reward config can only be changed while the program is in DRAFT status")
        r = db.query(Program_Reward_Config).filter(Program_Reward_Config.program_id == program.program_id).first()
        if r:
            rc = body.reward_config
            r.low_bounty_min = rc.low_bounty_min; r.low_bounty_max = rc.low_bounty_max
            r.medium_bounty_min = rc.medium_bounty_min; r.medium_bounty_max = rc.medium_bounty_max
            r.high_bounty_min = rc.high_bounty_min; r.high_bounty_max = rc.high_bounty_max
            r.critical_bounty_min = rc.critical_bounty_min; r.critical_bounty_max = rc.critical_bounty_max

    db.commit()
    write_audit(db, action="PROGRAM_UPDATED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="program", target_entity_id=program_id)
    db.commit()
    return {"message": "Program updated"}


@router.patch("/{program_id}/status")
def transition_program_status(
    program_id: str,
    body: ProgramStatusRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    org = _get_user_org(db, current_user.user_id)
    if current_user.user_type != UserType.ADMIN:
        if not org or org.organization_id != program.organization_id:
            raise HTTPException(403, "Access denied")
        if body.status == ProgramStatus.PUBLISHED and org.verified_status != OrgVerifiedStatus.VERIFIED:
            raise HTTPException(403, "Organization must be verified before it can publish program(s)")

    # Enforce valid one-way transitions
    valid_transitions = {
        ProgramStatus.DRAFT: [ProgramStatus.PUBLISHED],
        ProgramStatus.PUBLISHED: [ProgramStatus.CLOSED],
        ProgramStatus.CLOSED: [ProgramStatus.ARCHIVED],
    }
    allowed = valid_transitions.get(program.status, [])
    if body.status not in allowed:
        allowed_names = [s.value for s in allowed]
        raise HTTPException(
            400,
            f"Cannot transition from {program.status.value} to {body.status.value}. "
            f"Allowed: {allowed_names or 'none'}"
        )

    program.status = body.status
    program.updated_at = datetime.now(timezone.utc)
    db.commit()

    # G4 — revoke VPN access for all researchers when program is CLOSED or ARCHIVED
    if body.status in (ProgramStatus.CLOSED, ProgramStatus.ARCHIVED):
        active_prs = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == uuid_to_bin(program_id),
            Program_Researcher.vpn_username.isnot(None),
        ).all()
        for pr in active_prs:
            revoke_result = revoke_access(bin_to_uuid(pr.program_researcher_id), db)
            write_audit(
                db,
                action="VPN_ACCESS_REVOKED",
                user_id=bin_to_uuid(current_user.user_id),
                target_entity="program_researcher",
                target_entity_id=bin_to_uuid(pr.program_researcher_id),
                new_payload={**revoke_result, "reason": f"program_{body.status.value.lower()}"},
            )
        db.commit()

    write_audit(db, action="PROGRAM_STATUS_CHANGED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="program", target_entity_id=program_id,
                new_payload={"status": body.status.value})
    db.commit()
    return {"message": f"Program status changed to {body.status.value}"}


@router.delete("/{program_id}")
def delete_program(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    org = _get_user_org(db, current_user.user_id)
    if current_user.user_type != UserType.ADMIN:
        if not org or org.organization_id != program.organization_id:
            raise HTTPException(403, "Access denied")

    active_count = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == program.program_id,
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).count()
    if active_count > 0:
        raise HTTPException(409, "Cannot delete: program has active researchers working on it")

    from app.models.report import Vulnerability_Report
    from app.models.application import Application, NDAStatus
    from app.models.program import Scope

    report_count = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.program_id == program.program_id
    ).count()
    signed_nda_count = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == program.program_id,
        Program_Researcher.nda_status == NDAStatus.SIGNED,
    ).count()

    # Soft delete if legal/financial records exist or program was ever live
    if report_count > 0 or signed_nda_count > 0 or program.status != ProgramStatus.DRAFT:
        program.status = ProgramStatus.ARCHIVED
        program.updated_at = datetime.now(timezone.utc)
        db.commit()
        return {"message": "Program archived", "archived": True}

    # Hard delete — safe because it's a draft with no records
    db.query(Program_Researcher).filter(Program_Researcher.program_id == program.program_id).delete()
    db.query(Application).filter(Application.program_id == program.program_id).delete()
    db.query(Scope).filter(Scope.program_id == program.program_id).delete()
    db.query(Program_Setting).filter(Program_Setting.program_id == program.program_id).delete()
    db.query(Program_Reward_Config).filter(Program_Reward_Config.program_id == program.program_id).delete()
    db.delete(program)
    db.commit()
    return {"message": "Program deleted", "archived": False}


@router.post("/{program_id}/scope", status_code=201)
def add_scope(
    program_id: str,
    body: ScopeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    org = _get_user_org(db, current_user.user_id)
    if current_user.user_type != UserType.ADMIN:
        if not org or org.organization_id != program.organization_id:
            raise HTTPException(403, "Access denied")

    scope = Scope(
        scope_id=generate_uuid_bin(),
        program_id=program.program_id,
        asset_identifier=body.asset_identifier,
        asset_type=body.asset_type,
        instruction_notes=body.instruction_notes,
        is_in_scope=body.is_in_scope,
    )
    db.add(scope)
    db.commit()
    return {"message": "Scope added", "scope_id": bin_to_uuid(scope.scope_id)}


class SendInvitationRequest(BaseModel):
    researcher_email: EmailStr


@router.post("/{program_id}/invitations", status_code=201)
def send_invitation(
    program_id: str,
    body: SendInvitationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Org owner invites a specific researcher to a PRIVATE program."""
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only organization members can send invitations")

    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    org = _get_user_org(db, current_user.user_id)
    if not org or org.organization_id != program.organization_id:
        raise HTTPException(403, "Access denied")

    if program.visibility != ProgramVisibility.PRIVATE:
        raise HTTPException(400, "Invitations only apply to private programs")

    # Look up researcher by email
    from app.models.user import Researcher as ResearcherModel
    invited_user = db.query(User).filter(User.email == body.researcher_email).first()
    invited_researcher_id = None
    if invited_user and invited_user.user_type == UserType.RESEARCHER:
        r = db.query(ResearcherModel).filter(ResearcherModel.user_id == invited_user.user_id).first()
        if r:
            invited_researcher_id = r.researcher_id

    token = secrets.token_hex(32)
    inv = ProgramInvitation(
        invitation_id=generate_uuid_bin(),
        program_id=program.program_id,
        invited_researcher_id=invited_researcher_id,
        invited_email=body.researcher_email,
        invitation_token=token,
        status=InvitationStatus.PENDING,
        expires_at=datetime.now(timezone.utc) + timedelta(days=30),
    )
    db.add(inv)
    db.commit()

    # Notify researcher
    try:
        from app.tasks.email_tasks import send_selection_notification
        send_selection_notification.delay(
            researcher_email=body.researcher_email,
            program_title=program.title,
        )
    except Exception:
        pass

    return {"message": "Invitation sent", "invitation_id": bin_to_uuid(inv.invitation_id)}


@router.get("/{program_id}/invitations")
def list_invitations(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List invitations for a private program (org owner or admin)."""
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    if current_user.user_type != UserType.ADMIN:
        org = _get_user_org(db, current_user.user_id)
        if not org or org.organization_id != program.organization_id:
            raise HTTPException(403, "Access denied")

    invitations = db.query(ProgramInvitation).filter(
        ProgramInvitation.program_id == program.program_id
    ).all()

    return [
        {
            "invitation_id": bin_to_uuid(i.invitation_id),
            "invited_email": i.invited_email,
            "status": i.status,
            "expires_at": i.expires_at,
            "created_at": i.created_at,
        }
        for i in invitations
    ]


# ── B3: Program Analytics ────────────────────────────────────────────────────

@router.get("/{program_id}/analytics")
def get_program_analytics(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Program analytics — org members, staff, and admin only."""
    from app.models.report import Vulnerability_Report, Bug, ReportStatus
    from app.models.application import Program_Researcher, Application
    from app.models.user import UserType as UT
    from sqlalchemy import func

    prog = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not prog:
        raise HTTPException(404, "Program not found")

    if current_user.user_type == UT.ORG_MEMBER:
        from app.models.org import Organization_Member
        member = db.query(Organization_Member).filter(
            Organization_Member.organization_id == prog.organization_id,
            Organization_Member.user_id == current_user.user_id,
            Organization_Member.is_active == True,
        ).first()
        if not member:
            raise HTTPException(403, "Not a member of this program's organization")
    elif current_user.user_type not in [UT.STAFF, UT.ADMIN]:
        raise HTTPException(403, "Access denied")

    # Bug type distribution
    bugs_q = (
        db.query(Bug.bug_type, func.count(Bug.bug_id))
        .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
        .filter(Vulnerability_Report.program_id == prog.program_id)
        .group_by(Bug.bug_type)
        .all()
    )
    bug_type_distribution = {bt or "Unknown": cnt for bt, cnt in bugs_q}

    # Severity distribution
    severity_q = (
        db.query(Bug.final_severity, func.count(Bug.bug_id))
        .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
        .filter(Vulnerability_Report.program_id == prog.program_id)
        .group_by(Bug.final_severity)
        .all()
    )
    severity_distribution = {str(sev.value) if sev else "UNKNOWN": cnt for sev, cnt in severity_q}

    # Researcher funnel
    applied = db.query(Application).filter(Application.program_id == prog.program_id).count()
    accepted_researchers = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == prog.program_id
    ).count()
    submitted_reports = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.program_id == prog.program_id
    ).count()
    resolved_reports = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.program_id == prog.program_id,
        Vulnerability_Report.status == ReportStatus.RESOLVED,
    ).count()

    return {
        "bug_type_distribution": bug_type_distribution,
        "severity_distribution": severity_distribution,
        "researcher_funnel": {
            "applied": applied,
            "accepted": accepted_researchers,
            "submitted": submitted_reports,
            "resolved": resolved_reports,
        },
        "total_reports": submitted_reports,
        "resolved_reports": resolved_reports,
    }


# ── B7: Program Hall of Fame ──────────────────────────────────────────────────

@router.get("/{program_id}/hall-of-fame")
def get_hall_of_fame(
    program_id: str,
    db: Session = Depends(get_db),
):
    """Public hall of fame for researchers who found accepted bugs in this program."""
    from app.models.report import Vulnerability_Report, ReportStatus
    from app.models.user import Researcher as ResearcherModel, User as UserModel
    from sqlalchemy import func

    prog = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not prog:
        raise HTTPException(404, "Program not found")

    rows = (
        db.query(
            Vulnerability_Report.researcher_id,
            func.count(Vulnerability_Report.report_id).label("bugs_found"),
        )
        .filter(
            Vulnerability_Report.program_id == prog.program_id,
            Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.RESOLVED]),
        )
        .group_by(Vulnerability_Report.researcher_id)
        .all()
    )

    result = []
    for researcher_id, bugs_found in rows:
        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == researcher_id
        ).first()
        if not researcher:
            continue
        if not getattr(researcher, "hall_of_fame_opt_in", True):
            continue
        user = db.query(UserModel).filter(UserModel.user_id == researcher.user_id).first()
        score = float(researcher.reputation_score or 0)
        if score >= 75:
            badge = "Platinum"
        elif score >= 50:
            badge = "Gold"
        elif score >= 25:
            badge = "Silver"
        else:
            badge = "Bronze"
        result.append({
            "researcher_id": str(bin_to_uuid(researcher.researcher_id)),
            "username": user.username if user else "Anonymous",
            "badge_tier": badge,
            "bugs_found": bugs_found,
        })

    result.sort(key=lambda x: x["bugs_found"], reverse=True)
    return {"hall_of_fame": result, "program_name": prog.title}


@router.get("/{program_id}/scope")
def get_scope(
    program_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    # Only ACTIVE Program_Researchers OR org members OR admin can see scope
    if current_user:
        if current_user.user_type == UserType.RESEARCHER:
            from app.models.user import Researcher as ResearcherModel
            researcher = db.query(ResearcherModel).filter(ResearcherModel.user_id == current_user.user_id).first()
            if not researcher:
                raise HTTPException(403, "Researcher profile not found")
            raise_if_researcher_not_ready(db, current_user, researcher)
            pr = db.query(Program_Researcher).filter(
                Program_Researcher.program_id == program.program_id,
                Program_Researcher.researcher_id == researcher.researcher_id,
                Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
            ).first()
            if not pr:
                raise HTTPException(403, "You must be an active researcher in this program to view scope")
        elif current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN, UserType.STAFF]:
            raise HTTPException(403, "Access denied")
    else:
        raise HTTPException(401, "Authentication required")

    scopes = db.query(Scope).filter(Scope.program_id == program.program_id).all()
    return [
        {
            "scope_id": bin_to_uuid(s.scope_id),
            "asset_identifier": s.asset_identifier,
            "instruction_notes": s.instruction_notes,
            "is_in_scope": s.is_in_scope,
        }
        for s in scopes
    ]


# ── C4: SLA Compliance ─────────────────────────────────────────────────────
@router.get("/{program_id}/sla-compliance")
def get_sla_compliance(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return SLA compliance report for a program. Org/staff/admin only."""
    from app.models.report import Vulnerability_Report, ReportStatus

    prog = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not prog:
        raise HTTPException(404, "Program not found")

    if current_user.user_type == UserType.ORG_MEMBER:
        from app.models.org import Organization_Member
        member = db.query(Organization_Member).filter(
            Organization_Member.organization_id == prog.organization_id,
            Organization_Member.user_id == current_user.user_id,
            Organization_Member.is_active == True,
        ).first()
        if not member:
            raise HTTPException(403, "Access denied")
    elif current_user.user_type not in [UserType.STAFF, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    sla_days = 30  # default; could be extended to read from Program_Setting

    reports = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.program_id == prog.program_id
    ).all()

    total = len(reports)
    within_sla = 0
    breached = 0

    for r in reports:
        if r.status == ReportStatus.RESOLVED and r.submitted_at and r.updated_at:
            resolution_time = r.updated_at - r.submitted_at
            if resolution_time.days <= sla_days:
                within_sla += 1
            else:
                breached += 1

    compliance_pct = round((within_sla / total * 100) if total > 0 else 100.0, 1)
    return {
        "total_reports": total,
        "within_sla_count": within_sla,
        "breached_count": breached,
        "compliance_percentage": compliance_pct,
        "sla_days": sla_days,
    }
