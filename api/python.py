from fastapi import FastAPI, HTTPException, Depends, Query, Path
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime, date
import mysql.connector
from mysql.connector import pooling

app = FastAPI()

# ==========================================================
# Database Connection Pool
# ==========================================================
dbconfig = {
    "host": "localhost",
    "user": "root",
    "password": "yourpassword",
    "database": "yourdb"
}

pool = pooling.MySQLConnectionPool(pool_name="mypool",
                                    pool_size=5,
                                    **dbconfig)

def get_db():
    return pool.get_connection()

# ==========================================================
# Pydantic Schema (Equivalent to Joi)
# ==========================================================
class ProgramSchema(BaseModel):
    organization_id: int = Field(..., gt=0)
    owner_id: int = Field(..., gt=0)
    program_name: str = Field(..., max_length=255)
    program_slug: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    policy: Optional[str] = None
    reward_policy: Optional[str] = None
    min_reward: Optional[float] = Field(None, ge=0)
    max_reward: Optional[float] = Field(None, ge=0)
    currency: Optional[str] = Field(None, min_length=3, max_length=3)
    submission_limit_per_day: Optional[int] = Field(None, ge=1)
    status: Optional[str] = Field(None, pattern="^(draft|active|paused|closed)$")
    visibility: Optional[str] = Field(None, pattern="^(public|private)$")
    is_negotiation_enabled: Optional[bool] = None
    requires_nda: Optional[bool] = None
    launch_date: Optional[date] = None
    closed_at: Optional[date] = None
    tags: Optional[str] = None

    class Config:
        extra = "forbid"  # Equivalent to stripUnknown: true

# ==========================================================
# Utility Function
# ==========================================================
def is_valid_id(id: int):
    if id <= 0:
        raise HTTPException(status_code=400, detail="ID must be positive.")

# ==========================================================
# GET ALL (Pagination + Soft Delete)
# ==========================================================
@app.get("/program")
def get_all_programs(limit: int = Query(50, ge=1),
                     offset: int = Query(0, ge=0)):

    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    query = """
        SELECT * FROM program
        WHERE deleted_at IS NULL
        LIMIT %s OFFSET %s
    """
    cursor.execute(query, (limit, offset))
    result = cursor.fetchall()

    cursor.close()
    conn.close()

    return {"success": True, "data": result, "limit": limit, "offset": offset}

# ==========================================================
# GET ONE
# ==========================================================
@app.get("/program/{program_id}")
def get_program(program_id: int = Path(..., gt=0)):

    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    query = """
        SELECT * FROM program
        WHERE program_id = %s AND deleted_at IS NULL
    """
    cursor.execute(query, (program_id,))
    result = cursor.fetchone()

    cursor.close()
    conn.close()

    if not result:
        raise HTTPException(status_code=404, detail="Program not found.")

    return {"success": True, "data": result}

# ==========================================================
# CREATE
# ==========================================================
@app.post("/program", status_code=201)
def create_program(program: ProgramSchema):

    conn = get_db()
    cursor = conn.cursor()

    keys = program.dict().keys()
    values = tuple(program.dict().values())
    placeholders = ", ".join(["%s"] * len(keys))

    query = f"""
        INSERT INTO program ({", ".join(keys)})
        VALUES ({placeholders})
    """

    cursor.execute(query, values)
    conn.commit()

    program_id = cursor.lastrowid

    cursor.close()
    conn.close()

    return {
        "success": True,
        "message": "Program Added Successfully",
        "data": {"program_id": program_id}
    }

# ==========================================================
# UPDATE (Partial + Ownership + Soft Delete)
# ==========================================================
@app.put("/program/{program_id}")
def update_program(program_id: int,
                   program: ProgramSchema,
                   user_id: int = 1):  # Simulated authenticated user

    is_valid_id(program_id)

    conn = get_db()
    cursor = conn.cursor()

    data = program.dict(exclude_unset=True)

    if not data:
        raise HTTPException(status_code=400, detail="No valid fields provided.")

    updates = ", ".join([f"{k} = %s" for k in data.keys()])
    values = list(data.values())

    query = f"""
        UPDATE program
        SET {updates}, updated_at = NOW()
        WHERE program_id = %s
        AND owner_id = %s
        AND deleted_at IS NULL
    """

    values.extend([program_id, user_id])
    cursor.execute(query, tuple(values))
    conn.commit()

    if cursor.rowcount == 0:
        raise HTTPException(status_code=404,
                            detail="Not found or no permission.")

    cursor.close()
    conn.close()

    return {"success": True, "message": "Program updated successfully."}

# ==========================================================
# DELETE (Soft Delete)
# ==========================================================
@app.delete("/program/{program_id}")
def delete_program(program_id: int,
                   user_id: int = 1):  # Simulated authenticated user

    is_valid_id(program_id)

    conn = get_db()
    cursor = conn.cursor()

    query = """
        UPDATE program
        SET deleted_at = NOW(), updated_at = NOW()
        WHERE program_id = %s
        AND owner_id = %s
        AND deleted_at IS NULL
    """

    cursor.execute(query, (program_id, user_id))
    conn.commit()

    if cursor.rowcount == 0:
        raise HTTPException(status_code=404,
                            detail="Not found or no permission.")

    cursor.close()
    conn.close()

    return {"success": True, "message": "Program deleted successfully."}