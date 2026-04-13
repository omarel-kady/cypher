import ssl
from celery import Celery
from app.config import settings

_is_rediss = settings.REDIS_URL.startswith("rediss://")
_ssl_opts = {"ssl_cert_reqs": ssl.CERT_NONE} if _is_rediss else {}

celery_app = Celery(
    "cypher",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=[
        "app.tasks.email_tasks",
        "app.tasks.finance_tasks",
        "app.tasks.kyc_tasks",
        "app.tasks.doc_tasks",
    ],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    broker_use_ssl=_ssl_opts if _is_rediss else None,
    redis_backend_use_ssl=_ssl_opts if _is_rediss else None,
)
