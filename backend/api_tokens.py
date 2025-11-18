from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone
import uuid
import secrets
from auth import get_current_user

token_router = APIRouter()

# Models
class TokenCreate(BaseModel):
    name: str
    description: Optional[str] = None
    expires_at: Optional[str] = None

class TokenResponse(BaseModel):
    token_id: str
    name: str
    token: str
    description: Optional[str]
    created_at: str
    expires_at: Optional[str]
    last_used: Optional[str]

class TokenListResponse(BaseModel):
    token_id: str
    name: str
    token_preview: str  # Only show first 8 chars
    description: Optional[str]
    created_at: str
    expires_at: Optional[str]
    last_used: Optional[str]

# Routes
@token_router.post("/", response_model=TokenResponse)
async def create_api_token(
    token_data: TokenCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new API token for MCP server or external access"""
    from server import db
    
    token_id = str(uuid.uuid4())
    token = f"swh_{secrets.token_urlsafe(48)}"  # swh = Smart Web Helper prefix
    now = datetime.now(timezone.utc).isoformat()
    
    token_doc = {
        "token_id": token_id,
        "user_id": current_user["user_id"],
        "name": token_data.name,
        "token": token,
        "description": token_data.description,
        "created_at": now,
        "expires_at": token_data.expires_at,
        "last_used": None,
        "is_active": True
    }
    
    await db.api_tokens.insert_one(token_doc)
    
    return TokenResponse(
        token_id=token_id,
        name=token_data.name,
        token=token,
        description=token_data.description,
        created_at=now,
        expires_at=token_data.expires_at,
        last_used=None
    )

@token_router.get("/", response_model=List[TokenListResponse])
async def list_api_tokens(current_user: dict = Depends(get_current_user)):
    """List all API tokens for current user"""
    from server import db
    
    tokens = await db.api_tokens.find(
        {"user_id": current_user["user_id"], "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    return [
        TokenListResponse(
            token_id=t["token_id"],
            name=t["name"],
            token_preview=t["token"][:12] + "...",
            description=t.get("description"),
            created_at=t["created_at"],
            expires_at=t.get("expires_at"),
            last_used=t.get("last_used")
        )
        for t in tokens
    ]

@token_router.delete("/{token_id}")
async def revoke_api_token(
    token_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Revoke an API token"""
    from server import db
    
    result = await db.api_tokens.update_one(
        {"token_id": token_id, "user_id": current_user["user_id"]},
        {"$set": {"is_active": False}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Token not found")
    
    return {"message": "Token revoked successfully"}

# Helper function for validating API tokens (can be used in dependencies)
async def verify_api_token(token: str):
    """Verify API token and return associated user"""
    from server import db
    
    token_doc = await db.api_tokens.find_one(
        {"token": token, "is_active": True},
        {"_id": 0}
    )
    
    if not token_doc:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    # Check expiration
    if token_doc.get("expires_at"):
        expires_at = datetime.fromisoformat(token_doc["expires_at"])
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Token has expired")
    
    # Update last used timestamp
    await db.api_tokens.update_one(
        {"token": token},
        {"$set": {"last_used": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Get user
    user = await db.users.find_one(
        {"user_id": token_doc["user_id"]},
        {"_id": 0}
    )
    
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user
