from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import uuid
from auth import get_current_admin, hash_password

admin_router = APIRouter()

# Models
class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    is_admin: Optional[bool] = None
    is_active: Optional[bool] = None

class PlanCreate(BaseModel):
    name: str
    description: str
    price: float
    features: List[str]
    limits: Dict[str, int]  # e.g., {"automations": 100, "executions_per_month": 10000}

class PlanResponse(BaseModel):
    plan_id: str
    name: str
    description: str
    price: float
    features: List[str]
    limits: Dict[str, int]
    is_active: bool
    created_at: str
    updated_at: str

class StatsResponse(BaseModel):
    total_users: int
    total_automations: int
    total_executions: int
    total_recordings: int
    active_users_today: int

# Routes
@admin_router.get("/stats", response_model=StatsResponse)
async def get_platform_stats(current_admin: dict = Depends(get_current_admin)):
    """Get platform statistics"""
    from server import db
    
    total_users = await db.users.count_documents({})
    total_automations = await db.automations.count_documents({})
    total_executions = await db.executions.count_documents({})
    total_recordings = await db.recordings.count_documents({})
    
    # Active users today (created or executed something today)
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    active_users = await db.executions.distinct(
        "user_id",
        {"started_at": {"$gte": today.isoformat()}}
    )
    
    return StatsResponse(
        total_users=total_users,
        total_automations=total_automations,
        total_executions=total_executions,
        total_recordings=total_recordings,
        active_users_today=len(active_users)
    )

@admin_router.get("/users")
async def list_all_users(
    skip: int = 0,
    limit: int = 100,
    current_admin: dict = Depends(get_current_admin)
):
    """List all users (admin only)"""
    from server import db
    
    users = await db.users.find(
        {},
        {"_id": 0, "password": 0}  # Exclude password
    ).skip(skip).limit(limit).to_list(limit)
    
    return users

@admin_router.get("/users/{user_id}")
async def get_user_details(
    user_id: str,
    current_admin: dict = Depends(get_current_admin)
):
    """Get detailed user information"""
    from server import db
    
    user = await db.users.find_one(
        {"user_id": user_id},
        {"_id": 0, "password": 0}
    )
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get user stats
    automation_count = await db.automations.count_documents({"user_id": user_id})
    execution_count = await db.executions.count_documents({"user_id": user_id})
    recording_count = await db.recordings.count_documents({"user_id": user_id})
    
    return {
        **user,
        "stats": {
            "automations": automation_count,
            "executions": execution_count,
            "recordings": recording_count
        }
    }

@admin_router.put("/users/{user_id}")
async def update_user(
    user_id: str,
    update_data: UserUpdate,
    current_admin: dict = Depends(get_current_admin)
):
    """Update user details (admin only)"""
    from server import db
    
    user = await db.users.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.users.update_one(
        {"user_id": user_id},
        {"$set": update_dict}
    )
    
    return {"message": "User updated successfully"}

@admin_router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    current_admin: dict = Depends(get_current_admin)
):
    """Delete user and all their data"""
    from server import db
    
    # Delete user and all related data
    await db.users.delete_one({"user_id": user_id})
    await db.automations.delete_many({"user_id": user_id})
    await db.recordings.delete_many({"user_id": user_id})
    await db.executions.delete_many({"user_id": user_id})
    await db.api_tokens.delete_many({"user_id": user_id})
    
    return {"message": "User and all related data deleted successfully"}

@admin_router.get("/automations")
async def list_all_automations(
    skip: int = 0,
    limit: int = 100,
    current_admin: dict = Depends(get_current_admin)
):
    """List all automations across all users"""
    from server import db
    
    automations = await db.automations.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    return automations

@admin_router.delete("/automations/{automation_id}")
async def delete_any_automation(
    automation_id: str,
    current_admin: dict = Depends(get_current_admin)
):
    """Delete any automation (admin only)"""
    from server import db
    
    result = await db.automations.delete_one({"automation_id": automation_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    return {"message": "Automation deleted successfully"}

# Plans Management
@admin_router.post("/plans", response_model=PlanResponse)
async def create_plan(
    plan: PlanCreate,
    current_admin: dict = Depends(get_current_admin)
):
    """Create a new subscription plan"""
    from server import db
    
    plan_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    plan_doc = {
        "plan_id": plan_id,
        "name": plan.name,
        "description": plan.description,
        "price": plan.price,
        "features": plan.features,
        "limits": plan.limits,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    await db.plans.insert_one(plan_doc)
    return PlanResponse(**plan_doc)

@admin_router.get("/plans", response_model=List[PlanResponse])
async def list_plans(current_admin: dict = Depends(get_current_admin)):
    """List all subscription plans"""
    from server import db
    
    plans = await db.plans.find({}, {"_id": 0}).to_list(100)
    return [PlanResponse(**plan) for plan in plans]

@admin_router.put("/plans/{plan_id}")
async def update_plan(
    plan_id: str,
    plan_update: PlanCreate,
    current_admin: dict = Depends(get_current_admin)
):
    """Update a subscription plan"""
    from server import db
    
    update_dict = plan_update.model_dump()
    update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.plans.update_one(
        {"plan_id": plan_id},
        {"$set": update_dict}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Plan not found")
    
    return {"message": "Plan updated successfully"}

@admin_router.delete("/plans/{plan_id}")
async def delete_plan(
    plan_id: str,
    current_admin: dict = Depends(get_current_admin)
):
    """Delete a subscription plan"""
    from server import db
    
    result = await db.plans.delete_one({"plan_id": plan_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Plan not found")
    
    return {"message": "Plan deleted successfully"}
