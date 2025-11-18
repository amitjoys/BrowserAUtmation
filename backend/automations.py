from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import uuid
from auth import get_current_user

automation_router = APIRouter()

# Models
class AutomationCreate(BaseModel):
    name: str
    description: Optional[str] = None
    target_url: str
    steps: List[Dict[str, Any]]
    tags: Optional[List[str]] = []

class AutomationUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    target_url: Optional[str] = None
    steps: Optional[List[Dict[str, Any]]] = None
    tags: Optional[List[str]] = None
    is_active: Optional[bool] = None

class AutomationResponse(BaseModel):
    automation_id: str
    user_id: str
    name: str
    description: Optional[str]
    target_url: str
    steps: List[Dict[str, Any]]
    tags: List[str]
    is_active: bool
    execution_count: int
    last_executed: Optional[str]
    created_at: str
    updated_at: str

class ExecutionRequest(BaseModel):
    automation_id: str
    variables: Optional[Dict[str, Any]] = {}

class ExecutionResponse(BaseModel):
    execution_id: str
    automation_id: str
    status: str
    started_at: str
    completed_at: Optional[str]
    result: Optional[Dict[str, Any]]
    error: Optional[str]

# Routes
@automation_router.post("/", response_model=AutomationResponse)
async def create_automation(
    automation: AutomationCreate,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    automation_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    automation_doc = {
        "automation_id": automation_id,
        "user_id": current_user["user_id"],
        "name": automation.name,
        "description": automation.description,
        "target_url": automation.target_url,
        "steps": automation.steps,
        "tags": automation.tags or [],
        "is_active": True,
        "execution_count": 0,
        "last_executed": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.automations.insert_one(automation_doc)
    return AutomationResponse(**automation_doc)

@automation_router.get("/", response_model=List[AutomationResponse])
async def list_automations(
    skip: int = 0,
    limit: int = 100,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    automations = await db.automations.find(
        {"user_id": current_user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    return [AutomationResponse(**auto) for auto in automations]

@automation_router.get("/{automation_id}", response_model=AutomationResponse)
async def get_automation(
    automation_id: str,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    automation = await db.automations.find_one(
        {"automation_id": automation_id, "user_id": current_user["user_id"]},
        {"_id": 0}
    )
    
    if not automation:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    return AutomationResponse(**automation)

@automation_router.put("/{automation_id}", response_model=AutomationResponse)
async def update_automation(
    automation_id: str,
    update_data: AutomationUpdate,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    automation = await db.automations.find_one(
        {"automation_id": automation_id, "user_id": current_user["user_id"]}
    )
    
    if not automation:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.automations.update_one(
        {"automation_id": automation_id},
        {"$set": update_dict}
    )
    
    updated_automation = await db.automations.find_one(
        {"automation_id": automation_id},
        {"_id": 0}
    )
    
    return AutomationResponse(**updated_automation)

@automation_router.delete("/{automation_id}")
async def delete_automation(
    automation_id: str,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    result = await db.automations.delete_one(
        {"automation_id": automation_id, "user_id": current_user["user_id"]}
    )
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    return {"message": "Automation deleted successfully"}

@automation_router.post("/execute", response_model=ExecutionResponse)
async def execute_automation(
    execution: ExecutionRequest,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    # Verify automation belongs to user
    automation = await db.automations.find_one(
        {"automation_id": execution.automation_id, "user_id": current_user["user_id"]}
    )
    
    if not automation:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    if not automation.get("is_active", True):
        raise HTTPException(status_code=400, detail="Automation is not active")
    
    execution_id = str(uuid.uuid4())
    started_at = datetime.now(timezone.utc).isoformat()
    
    execution_doc = {
        "execution_id": execution_id,
        "automation_id": execution.automation_id,
        "user_id": current_user["user_id"],
        "status": "queued",
        "started_at": started_at,
        "completed_at": None,
        "result": None,
        "error": None,
        "variables": execution.variables
    }
    
    await db.executions.insert_one(execution_doc)
    
    # Update automation execution count
    await db.automations.update_one(
        {"automation_id": execution.automation_id},
        {
            "$inc": {"execution_count": 1},
            "$set": {"last_executed": started_at}
        }
    )
    
    return ExecutionResponse(
        execution_id=execution_id,
        automation_id=execution.automation_id,
        status="queued",
        started_at=started_at,
        completed_at=None,
        result=None,
        error=None
    )

@automation_router.get("/executions/history", response_model=List[ExecutionResponse])
async def get_execution_history(
    skip: int = 0,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    executions = await db.executions.find(
        {"user_id": current_user["user_id"]},
        {"_id": 0}
    ).sort("started_at", -1).skip(skip).limit(limit).to_list(limit)
    
    return [ExecutionResponse(**exec) for exec in executions]
