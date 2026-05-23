import os
import sys

# Ensure backend root is in python path for all Celery worker processes
backend_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if backend_root not in sys.path:
    sys.path.insert(0, backend_root)

from celery import Celery
from celery.schedules import crontab
from app.config import settings

_is_rediss = settings.REDIS_URL.startswith("rediss://")

celery_app = Celery(
    "cypher",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=[
        "app.tasks.email_tasks",
        "app.tasks.finance_tasks",
        "app.tasks.kyc_tasks",
        "app.tasks.doc_tasks",
        "app.tasks.vpn_tasks",
        "app.tasks.ai_tasks",
    ],
)

celery_app.conf.beat_schedule = {
    **getattr(celery_app.conf, "beat_schedule", {}),
    "vpn-monthly-billing": {
        "task": "app.tasks.vpn_tasks.vpn_billing_task",
        "schedule": crontab(day_of_month=1, hour=0, minute=0),
    },
}

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    broker_use_ssl={"ssl_cert_reqs": "none"} if _is_rediss else None,
    redis_backend_use_ssl={"ssl_cert_reqs": "none"} if _is_rediss else None,
    task_routes={
        "retrain_ml_model":      {"queue": "ml_ops"},
        "append_to_ml_training": {"queue": "ml_ops"},
    },
    # Reduce Redis request count (~30x fewer reads vs defaults)
    broker_heartbeat=60,
    broker_transport_options={"visibility_timeout": 3600, "socket_keepalive": True},
    worker_prefetch_multiplier=1,
    result_expires=3600,
    task_acks_late=True,
    # Stop Celery from spamming Redis with gossip/events
    worker_send_task_events=False,
    task_send_sent_event=False,
    worker_enable_remote_control=False,
)
