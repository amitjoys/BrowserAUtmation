from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
import uuid
from auth import get_current_user

analytics_router = APIRouter()

# Models
class AnalyticsEvent(BaseModel):
    event: str
    data: Optional[Dict[str, Any]] = {}
    timestamp: Optional[int] = None
    browser: Optional[str] = None

class AnalyticsResponse(BaseModel):
    event_id: str
    user_id: str
    event: str
    data: Dict[str, Any]
    timestamp: str
    browser: Optional[str]

class StatsResponse(BaseModel):
    total_automations: int
    total_recordings: int
    total_executions: int
    successful_executions: int
    failed_executions: int
    success_rate: float
    most_used_automations: List[Dict[str, Any]]
    recent_activity: List[Dict[str, Any]]

# Routes
@analytics_router.post("/", response_model=AnalyticsResponse)
async def log_analytics_event(
    event: AnalyticsEvent,
    current_user: dict = Depends(get_current_user)
):
    """Log an analytics event from the extension"""
    from server import db
    
    event_id = str(uuid.uuid4())
    timestamp = datetime.fromtimestamp(event.timestamp / 1000) if event.timestamp else datetime.now(timezone.utc)
    
    event_doc = {
        "event_id": event_id,
        "user_id": current_user["user_id"],
        "event": event.event,
        "data": event.data,
        "timestamp": timestamp.isoformat(),
        "browser": event.browser,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.analytics.insert_one(event_doc)
    return AnalyticsResponse(**event_doc)

@analytics_router.get("/stats", response_model=StatsResponse)
async def get_user_stats(
    current_user: dict = Depends(get_current_user)
):
    """Get comprehensive user statistics"""
    from server import db
    
    user_id = current_user["user_id"]
    
    # Count totals
    total_automations = await db.automations.count_documents({"user_id": user_id})
    total_recordings = await db.recordings.count_documents({"user_id": user_id})
    
    # Execution stats
    executions = await db.analytics.find({
        "user_id": user_id,
        "event": "automation_completed"
    }).to_list(1000)
    
    total_executions = len(executions)
    successful_executions = sum(1 for e in executions if e.get("data", {}).get("success"))
    failed_executions = total_executions - successful_executions
    success_rate = (successful_executions / total_executions * 100) if total_executions > 0 else 0
    
    # Most used automations
    automation_usage = {}
    for execution in executions:
        auto_id = execution.get("data", {}).get("automation_id")
        if auto_id:
            automation_usage[auto_id] = automation_usage.get(auto_id, 0) + 1
    
    most_used_ids = sorted(automation_usage.items(), key=lambda x: x[1], reverse=True)[:5]
    most_used_automations = []
    
    for auto_id, count in most_used_ids:
        automation = await db.automations.find_one(
            {"automation_id": auto_id, "user_id": user_id},
            {"_id": 0, "name": 1, "automation_id": 1}
        )
        if automation:
            most_used_automations.append({
                "automation_id": auto_id,
                "name": automation.get("name", "Unknown"),
                "execution_count": count
            })
    
    # Recent activity
    recent_events = await db.analytics.find(
        {"user_id": user_id}
    ).sort("timestamp", -1).limit(10).to_list(10)
    
    recent_activity = [{
        "event": e.get("event"),
        "timestamp": e.get("timestamp"),
        "data": e.get("data", {})
    } for e in recent_events]
    
    return StatsResponse(
        total_automations=total_automations,
        total_recordings=total_recordings,
        total_executions=total_executions,
        successful_executions=successful_executions,
        failed_executions=failed_executions,
        success_rate=round(success_rate, 2),
        most_used_automations=most_used_automations,
        recent_activity=recent_activity
    )

@analytics_router.get("/events")
async def get_analytics_events(
    event_type: Optional[str] = None,
    limit: int = 100,
    current_user: dict = Depends(get_current_user)
):
    """Get analytics events with optional filtering"""
    from server import db
    
    query = {"user_id": current_user["user_id"]}
    if event_type:
        query["event"] = event_type
    
    events = await db.analytics.find(
        query,
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    
    return {"events": events, "count": len(events)}

@analytics_router.delete("/events")
async def clear_analytics_events(
    current_user: dict = Depends(get_current_user)
):
    """Clear all analytics events for the user"""
    from server import db
    
    result = await db.analytics.delete_many({"user_id": current_user["user_id"]})
    
    return {
        "message": "Analytics events cleared",
        "deleted_count": result.deleted_count
    }
