import logging
import secrets
from datetime import datetime, timezone

from app.config import settings
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


def _db():
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(settings.DATABASE_URL)
    return sessionmaker(bind=engine)()


@celery_app.task(name="app.tasks.vpn_tasks.vpn_provisioning_task", bind=True, max_retries=3)
def vpn_provisioning_task(self, request_id: str):
    db = _db()
    try:
        from app.models.application import Program_Researcher, ProgramResearcherStatus
        from app.models.vpn import VPNProvisioningStatus, VPN_ProvisioningRequest
        from app.services.vpn_service import generate_totp_secret, generate_vpn_credentials
        from app.utils.audit import write_audit
        from app.utils.uuid_helpers import bin_to_uuid, uuid_to_bin

        req = db.query(VPN_ProvisioningRequest).filter(VPN_ProvisioningRequest.request_id == uuid_to_bin(request_id)).first()
        if not req:
            logger.error("VPN provisioning request %s not found", request_id)
            return {"error": "not_found"}
        req.provisioning_status = VPNProvisioningStatus.PROVISIONING
        db.commit()

        used_ips = [pr.assigned_ip_address for pr in db.query(Program_Researcher).all() if pr.assigned_ip_address]
        active_researchers = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == req.program_id,
            Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
        ).all()
        provisioned = 0
        for pr in active_researchers:
            if pr.vpn_username and pr.vpn_password and pr.testing_totp_secret:
                continue
            creds = generate_vpn_credentials(bin_to_uuid(pr.researcher_id), bin_to_uuid(req.program_id), used_ips)
            pr.vpn_username = creds["vpn_username"]
            pr.assigned_ip_address = creds["assigned_ip_address"]
            pr.vpn_password = secrets.token_urlsafe(16)
            pr.testing_totp_secret = generate_totp_secret()
            pr.mfa_confirmed = False
            used_ips.append(creds["assigned_ip_address"])
            provisioned += 1

        req.provisioning_status = VPNProvisioningStatus.ACTIVE
        req.provisioned_at = datetime.now(timezone.utc)
        write_audit(
            db,
            action="VPN_PROVISIONING_COMPLETED",
            target_entity="vpn_provisioning_request",
            target_entity_id=request_id,
            new_payload={"provisioned_count": provisioned},
        )
        db.commit()
        return {"status": "ACTIVE", "provisioned": provisioned}
    except Exception as exc:
        logger.exception("VPN provisioning failed for %s", request_id)
        try:
            from app.models.vpn import VPNProvisioningStatus, VPN_ProvisioningRequest
            from app.utils.audit import write_audit
            from app.utils.uuid_helpers import uuid_to_bin
            req = db.query(VPN_ProvisioningRequest).filter(VPN_ProvisioningRequest.request_id == uuid_to_bin(request_id)).first()
            if req:
                req.provisioning_status = VPNProvisioningStatus.FAILED
                write_audit(db, "VPN_PROVISIONING_FAILED", target_entity="vpn_provisioning_request", target_entity_id=request_id, new_payload={"error": str(exc)[:300]})
                db.commit()
        finally:
            raise self.retry(exc=exc, countdown=60)
    finally:
        db.close()


@celery_app.task(name="app.tasks.vpn_tasks.vpn_billing_task")
def vpn_billing_task():
    db = _db()
    try:
        from app.models.application import Program_Researcher, ProgramResearcherStatus
        from app.models.program import Program
        from app.models.vpn import VPNMode, VPNProvisioningStatus, VPN_ProvisioningRequest
        from app.services.hybrid_vpn_service import charge_vpn_fee
        from app.utils.audit import write_audit
        from app.utils.uuid_helpers import bin_to_uuid

        active_requests = (
            db.query(VPN_ProvisioningRequest)
            .join(Program, Program.program_id == VPN_ProvisioningRequest.program_id)
            .filter(
                Program.vpn_mode == VPNMode.CYPHER_MANAGED,
                VPN_ProvisioningRequest.provisioning_status == VPNProvisioningStatus.ACTIVE,
            )
            .all()
        )
        charged = 0
        skipped = 0
        for req in active_requests:
            researcher_count = db.query(Program_Researcher).filter(
                Program_Researcher.program_id == req.program_id,
                Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
            ).count()
            if researcher_count <= 0:
                continue
            try:
                amount = charge_vpn_fee(bin_to_uuid(req.organization_id), bin_to_uuid(req.program_id), researcher_count, db)
                write_audit(
                    db,
                    "VPN_MONTHLY_FEE_CHARGED",
                    target_entity="program",
                    target_entity_id=bin_to_uuid(req.program_id),
                    new_payload={"amount": str(amount), "researcher_count": researcher_count},
                )
                charged += 1
            except Exception as charge_exc:
                # Insufficient balance or other error — log and continue to next program
                logger.warning("VPN billing skipped for program %s: %s", bin_to_uuid(req.program_id), charge_exc)
                write_audit(
                    db,
                    "VPN_MONTHLY_FEE_FAILED",
                    target_entity="program",
                    target_entity_id=bin_to_uuid(req.program_id),
                    new_payload={"error": str(charge_exc)[:200], "researcher_count": researcher_count},
                )
                skipped += 1
                db.rollback()
        db.commit()
        return {"charged_programs": charged, "skipped_programs": skipped}
    finally:
        db.close()
