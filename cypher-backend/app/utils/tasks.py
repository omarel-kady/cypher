import logging
from fastapi import BackgroundTasks

logger = logging.getLogger(__name__)

def enqueue_task_safely(celery_task, *args, background_tasks: BackgroundTasks = None, **kwargs):
    """
    Safely enqueues a Celery task using .delay().
    If Celery is down, it falls back to running the task via FastAPI's BackgroundTasks.
    """
    try:
        celery_task.delay(*args, **kwargs)
        logger.info(f"Successfully enqueued Celery task: {getattr(celery_task, 'name', celery_task.__name__)}")
        return True
    except Exception as e:
        logger.error(
            f"Failed to enqueue Celery task {getattr(celery_task, 'name', celery_task.__name__)}: {e}. "
            f"Falling back to FastAPI BackgroundTasks."
        )
        if background_tasks is not None:
            # Bound tasks expect 'self' as their first argument.
            is_bound = getattr(celery_task, "bind", False)
            if is_bound:
                background_tasks.add_task(celery_task, None, *args, **kwargs)
            else:
                background_tasks.add_task(celery_task, *args, **kwargs)
            logger.info("Successfully scheduled task in FastAPI BackgroundTasks fallback.")
        return False
