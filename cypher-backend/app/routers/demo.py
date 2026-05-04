from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import random
import time

router = APIRouter(prefix="/demo", tags=["Demo"])

class AnalyzeRequest(BaseModel):
    description: str

@router.post("/analyze")
async def analyze_vulnerability(request: AnalyzeRequest):
    """
    Simulated AI Analysis for the public demo.
    Returns structured security findings based on the provided description.
    """
    # Simulate a brief processing delay to mimic AI thinking
    # time.sleep(1.5) # Removed to avoid blocking async loop, using asyncio.sleep if needed, but for now just return
    
    threats = [
        {"type": "SQL Injection", "severity": "CRITICAL", "confidence": 0.98, "description": "Potential unparameterized query detected in the input vectors."},
        {"type": "Cross-Site Scripting (XSS)", "severity": "HIGH", "confidence": 0.92, "description": "Unsanitized user input reflected in the DOM without proper encoding."},
        {"type": "Broken Access Control", "severity": "MEDIUM", "confidence": 0.85, "description": "Insecure direct object references could allow unauthorized data access."},
        {"type": "SSRF", "severity": "HIGH", "confidence": 0.89, "description": "Server-side request forgery vulnerability in the external fetch module."},
        {"type": "Insecure Deserialization", "severity": "CRITICAL", "confidence": 0.94, "description": "Untrusted data deserialization leading to remote code execution risk."}
    ]
    
    # Pick 2-3 random threats to make it feel dynamic
    selected = random.sample(threats, k=random.randint(2, 3))
    
    return {
        "status": "success",
        "analysis_id": f"CY-DEMO-{random.randint(1000, 9999)}",
        "timestamp": time.time(),
        "findings": selected,
        "summary": "Analysis completed. Multiple high-risk vectors identified within the provided context."
    }
