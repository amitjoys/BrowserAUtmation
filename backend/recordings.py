from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
import uuid
from auth import get_current_user

recording_router = APIRouter()

# Models
class RecordingCreate(BaseModel):
    name: str
    url: str
    actions: List[Dict[str, Any]]
    metadata: Optional[Dict[str, Any]] = {}

class RecordingResponse(BaseModel):
    recording_id: str
    user_id: str
    name: str
    url: str
    actions: List[Dict[str, Any]]
    metadata: Dict[str, Any]
    created_at: str

# Routes
@recording_router.post("/", response_model=RecordingResponse)
async def save_recording(
    recording: RecordingCreate,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    recording_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    recording_doc = {
        "recording_id": recording_id,
        "user_id": current_user["user_id"],
        "name": recording.name,
        "url": recording.url,
        "actions": recording.actions,
        "metadata": recording.metadata or {},
        "created_at": now
    }
    
    await db.recordings.insert_one(recording_doc)
    return RecordingResponse(**recording_doc)

@recording_router.get("/", response_model=List[RecordingResponse])
async def list_recordings(
    skip: int = 0,
    limit: int = 100,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    recordings = await db.recordings.find(
        {"user_id": current_user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    return [RecordingResponse(**rec) for rec in recordings]

@recording_router.get("/{recording_id}", response_model=RecordingResponse)
async def get_recording(
    recording_id: str,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    recording = await db.recordings.find_one(
        {"recording_id": recording_id, "user_id": current_user["user_id"]},
        {"_id": 0}
    )
    
    if not recording:
        raise HTTPException(status_code=404, detail="Recording not found")
    
    return RecordingResponse(**recording)

@recording_router.delete("/{recording_id}")
async def delete_recording(
    recording_id: str,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    result = await db.recordings.delete_one(
        {"recording_id": recording_id, "user_id": current_user["user_id"]}
    )
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Recording not found")
    
    return {"message": "Recording deleted successfully"}

@recording_router.post("/convert/{recording_id}")
async def convert_to_automation(
    recording_id: str,
    name: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    from server import db
    
    recording = await db.recordings.find_one(
        {"recording_id": recording_id, "user_id": current_user["user_id"]},
        {"_id": 0}
    )
    
    if not recording:
        raise HTTPException(status_code=404, detail="Recording not found")
    
    automation_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    automation_doc = {
        "automation_id": automation_id,
        "user_id": current_user["user_id"],
        "name": name or f"Automation from {recording['name']}",
        "description": f"Converted from recording: {recording['name']}",
        "target_url": recording["url"],
        "steps": recording["actions"],
        "tags": ["converted-from-recording"],
        "is_active": True,
        "execution_count": 0,
        "last_executed": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.automations.insert_one(automation_doc)
    
    return {
        "message": "Recording converted to automation successfully",
        "automation_id": automation_id
    }
