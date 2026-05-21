import time
from unittest.mock import patch, MagicMock
import pytest
from app.tasks.email_tasks import send_verification_email, send_mfa_code_email

def test_email_task_fallback_no_workers():
    """Verify that if no workers are active, the task executes directly in a background thread."""
    with patch("app.tasks.email_tasks.celery_app.control.inspect") as mock_inspect, \
         patch("app.services.email_service.send_email") as mock_send_email:
         
        # Mock inspect().stats() to return None (no workers online)
        mock_inspect_obj = MagicMock()
        mock_inspect_obj.stats.return_value = None
        mock_inspect.return_value = mock_inspect_obj
        
        # Trigger task via delay()
        send_verification_email.delay(user_id="test-uuid", email="test_fallback@example.com", token="test-token-xyz")
        
        # Wait for the background thread to execute
        start_time = time.time()
        success = False
        while time.time() - start_time < 3.0:
            if mock_send_email.called:
                success = True
                break
            time.sleep(0.05)
            
        assert success, "Fallback direct email sending was not triggered"
        assert mock_send_email.call_count == 1
        args, kwargs = mock_send_email.call_args
        assert kwargs["to"] == "test_fallback@example.com"
        assert "test-token-xyz" in kwargs["body"]


def test_email_task_with_active_workers():
    """Verify that if Celery workers are active, the task is dispatched via Celery as usual."""
    with patch("app.tasks.email_tasks.celery_app.control.inspect") as mock_inspect, \
         patch("celery.Task.apply_async") as mock_super_apply_async, \
         patch("app.services.email_service.send_email") as mock_send_email:
         
        # Mock inspect().stats() to return active workers list
        mock_inspect_obj = MagicMock()
        mock_inspect_obj.stats.return_value = {"celery@worker-node": {}}
        mock_inspect.return_value = mock_inspect_obj
        
        # Trigger task via delay()
        send_verification_email.delay(user_id="test-uuid", email="test_celery@example.com", token="test-token-abc")
        
        # Wait to check if Celery's apply_async is called
        start_time = time.time()
        success = False
        while time.time() - start_time < 3.0:
            if mock_super_apply_async.called:
                success = True
                break
            time.sleep(0.05)
            
        assert success, "Task was not queued via Celery when workers were active"
        assert not mock_send_email.called, "Direct execution should not occur if Celery workers are online"
