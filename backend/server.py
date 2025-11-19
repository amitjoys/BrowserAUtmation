from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any
import jwt
from passlib.context import CryptContext
from pydantic import BaseModel, Field, ConfigDict, EmailStr
import uuid

# Import modules
from auth import auth_router, get_current_user, get_current_admin
from automations import automation_router
from recordings import recording_router
from ai_orchestrator import orchestrator_router
from admin import admin_router
from api_tokens import token_router
from analytics import analytics_router
from skills import router as skills_router
from skill_learner import router as skill_learner_router

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Export db for other modules
import sys
sys.modules[__name__].db = db

# Database dependency
def get_database():
    return db

# Create the main app without a prefix
app = FastAPI(title="Smart Web Automation API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

@api_router.get("/")
async def root():
    return {"message": "Smart Web Automation API v1.0", "status": "operational"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include all routers
api_router.include_router(auth_router, prefix="/auth", tags=["Authentication"])
api_router.include_router(automation_router, prefix="/automations", tags=["Automations"])
api_router.include_router(recording_router, prefix="/recordings", tags=["Recordings"])
api_router.include_router(orchestrator_router, prefix="/orchestrator", tags=["AI Orchestrator"])
api_router.include_router(admin_router, prefix="/admin", tags=["Admin"])
api_router.include_router(token_router, prefix="/tokens", tags=["API Tokens"])
api_router.include_router(analytics_router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(skills_router, tags=["Skills"])
api_router.include_router(skill_learner_router, tags=["Skill Learner"])

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_db():
    # Create indexes for performance
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id")
    await db.automations.create_index("user_id")
    await db.automations.create_index("created_at")
    await db.recordings.create_index("user_id")
    await db.api_tokens.create_index("user_id")
    await db.api_tokens.create_index("token", unique=True)
    await db.analytics.create_index("user_id")
    await db.analytics.create_index("timestamp")
    await db.analytics.create_index("event")
    logger.info("Database indexes created successfully")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
