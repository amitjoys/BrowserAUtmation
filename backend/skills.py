from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime
import uuid
from motor.motor_asyncio import AsyncIOMotorDatabase
from auth import get_current_user, get_current_admin
from database import get_database

router = APIRouter(prefix="/api/skills", tags=["skills"])

# Pydantic Models
class SkillVariation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    selectors: List[Dict[str, Any]]  # List of selector patterns
    actions: List[Dict[str, Any]]  # List of actions to perform
    success_rate: float = 0.0
    usage_count: int = 0
    last_used: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Skill(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str  # e.g., 'captcha', 'form_filling', 'table_scraping', 'navigation'
    description: str
    tags: List[str] = []
    variations: List[SkillVariation] = []
    total_usage: int = 0
    overall_success_rate: float = 0.0
    training_examples: List[Dict[str, Any]] = []  # Training data
    is_active: bool = True
    created_by: str  # admin user_id
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class SkillCreate(BaseModel):
    name: str
    category: str
    description: str
    tags: List[str] = []

class SkillUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[List[str]] = None
    is_active: Optional[bool] = None

class VariationCreate(BaseModel):
    name: str
    description: Optional[str] = None
    selectors: List[Dict[str, Any]]
    actions: List[Dict[str, Any]]

class TrainingExample(BaseModel):
    url: str
    page_structure: Dict[str, Any]
    user_actions: List[Dict[str, Any]]
    success: bool
    notes: Optional[str] = None

class SkillMatch(BaseModel):
    skill_id: str
    variation_id: str
    confidence: float
    skill_name: str
    variation_name: str

# API Endpoints

@router.post("/", response_model=Skill)
async def create_skill(
    skill_data: SkillCreate,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Create a new skill (Admin only)"""
    skill = Skill(
        **skill_data.dict(),
        created_by=current_user["user_id"]
    )
    
    result = await db.skills.insert_one(skill.dict())
    
    # Create indexes
    await db.skills.create_index("name")
    await db.skills.create_index("category")
    await db.skills.create_index("tags")
    await db.skills.create_index("is_active")
    
    return skill

@router.get("/", response_model=List[Skill])
async def get_skills(
    category: Optional[str] = None,
    tag: Optional[str] = None,
    active_only: bool = True,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Get all skills with optional filters (Admin only)"""
    query = {}
    
    if category:
        query["category"] = category
    if tag:
        query["tags"] = tag
    if active_only:
        query["is_active"] = True
    
    skills = await db.skills.find(query).to_list(length=None)
    return skills

@router.get("/categories")
async def get_categories(
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Get all unique skill categories"""
    categories = await db.skills.distinct("category")
    return {"categories": categories}

@router.get("/{skill_id}", response_model=Skill)
async def get_skill(
    skill_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Get a specific skill by ID"""
    skill = await db.skills.find_one({"id": skill_id})
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    return skill

@router.put("/{skill_id}", response_model=Skill)
async def update_skill(
    skill_id: str,
    skill_update: SkillUpdate,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Update a skill (Admin only)"""
    skill = await db.skills.find_one({"id": skill_id})
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    
    update_data = skill_update.dict(exclude_unset=True)
    update_data["updated_at"] = datetime.utcnow()
    
    await db.skills.update_one(
        {"id": skill_id},
        {"$set": update_data}
    )
    
    updated_skill = await db.skills.find_one({"id": skill_id})
    return updated_skill

@router.delete("/{skill_id}")
async def delete_skill(
    skill_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Delete a skill (Admin only)"""
    result = await db.skills.delete_one({"id": skill_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Skill not found")
    return {"message": "Skill deleted successfully"}

# Variation Management

@router.post("/{skill_id}/variations", response_model=SkillVariation)
async def add_variation(
    skill_id: str,
    variation_data: VariationCreate,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Add a variation to a skill"""
    skill = await db.skills.find_one({"id": skill_id})
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    
    variation = SkillVariation(**variation_data.dict())
    
    await db.skills.update_one(
        {"id": skill_id},
        {
            "$push": {"variations": variation.dict()},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return variation

@router.put("/{skill_id}/variations/{variation_id}")
async def update_variation(
    skill_id: str,
    variation_id: str,
    variation_update: VariationCreate,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Update a skill variation"""
    skill = await db.skills.find_one({"id": skill_id})
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    
    # Update the specific variation
    await db.skills.update_one(
        {"id": skill_id, "variations.id": variation_id},
        {
            "$set": {
                "variations.$": {**variation_update.dict(), "id": variation_id},
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    return {"message": "Variation updated successfully"}

@router.delete("/{skill_id}/variations/{variation_id}")
async def delete_variation(
    skill_id: str,
    variation_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Delete a skill variation"""
    await db.skills.update_one(
        {"id": skill_id},
        {
            "$pull": {"variations": {"id": variation_id}},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    return {"message": "Variation deleted successfully"}

# Training

@router.post("/{skill_id}/training")
async def add_training_example(
    skill_id: str,
    training_data: TrainingExample,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Add a training example to a skill"""
    skill = await db.skills.find_one({"id": skill_id})
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    
    example = training_data.dict()
    example["created_at"] = datetime.utcnow()
    example["created_by"] = current_user["user_id"]
    
    await db.skills.update_one(
        {"id": skill_id},
        {
            "$push": {"training_examples": example},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"message": "Training example added successfully"}

# Skill Matching and Execution

@router.post("/match")
async def match_skill(
    page_context: Dict[str, Any] = Body(...),
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Find matching skills for a given page context"""
    # Get active skills
    skills = await db.skills.find({"is_active": True}).to_list(length=None)
    
    matches = []
    
    for skill in skills:
        for variation in skill.get("variations", []):
            confidence = calculate_confidence(page_context, variation)
            if confidence > 0.5:  # Threshold for matching
                matches.append(SkillMatch(
                    skill_id=skill["id"],
                    variation_id=variation["id"],
                    confidence=confidence,
                    skill_name=skill["name"],
                    variation_name=variation["name"]
                ))
    
    # Sort by confidence
    matches.sort(key=lambda x: x.confidence, reverse=True)
    
    return {"matches": matches[:5]}  # Return top 5 matches

@router.post("/{skill_id}/execute")
async def execute_skill(
    skill_id: str,
    variation_id: Optional[str] = None,
    context: Dict[str, Any] = Body(...),
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Get execution instructions for a skill"""
    skill = await db.skills.find_one({"id": skill_id})
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    
    # Find the best variation
    if variation_id:
        variation = next((v for v in skill["variations"] if v["id"] == variation_id), None)
        if not variation:
            raise HTTPException(status_code=404, detail="Variation not found")
    else:
        # Use the variation with highest success rate
        variations = skill["variations"]
        if not variations:
            raise HTTPException(status_code=400, detail="No variations available")
        variation = max(variations, key=lambda v: v["success_rate"])
    
    # Update usage stats
    await db.skills.update_one(
        {"id": skill_id, "variations.id": variation["id"]},
        {
            "$inc": {
                "total_usage": 1,
                "variations.$.usage_count": 1
            },
            "$set": {
                "variations.$.last_used": datetime.utcnow()
            }
        }
    )
    
    return {
        "skill": skill["name"],
        "variation": variation["name"],
        "selectors": variation["selectors"],
        "actions": variation["actions"]
    }

@router.post("/{skill_id}/feedback")
async def record_skill_feedback(
    skill_id: str,
    variation_id: str,
    success: bool = Body(...),
    error: Optional[str] = Body(None),
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Record feedback on skill execution to improve success rates"""
    skill = await db.skills.find_one({"id": skill_id})
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    
    # Find the variation
    variation_idx = next(
        (i for i, v in enumerate(skill["variations"]) if v["id"] == variation_id),
        None
    )
    
    if variation_idx is None:
        raise HTTPException(status_code=404, detail="Variation not found")
    
    variation = skill["variations"][variation_idx]
    usage_count = variation.get("usage_count", 1)
    current_success_rate = variation.get("success_rate", 0.0)
    
    # Calculate new success rate using moving average
    if success:
        new_success_rate = (
            (current_success_rate * (usage_count - 1)) + 1.0
        ) / usage_count
    else:
        new_success_rate = (
            (current_success_rate * (usage_count - 1)) + 0.0
        ) / usage_count
    
    await db.skills.update_one(
        {"id": skill_id, "variations.id": variation_id},
        {
            "$set": {
                "variations.$.success_rate": new_success_rate
            }
        }
    )
    
    # Recalculate overall skill success rate
    updated_skill = await db.skills.find_one({"id": skill_id})
    variations = updated_skill["variations"]
    if variations:
        avg_success = sum(v["success_rate"] for v in variations) / len(variations)
        await db.skills.update_one(
            {"id": skill_id},
            {"$set": {"overall_success_rate": avg_success}}
        )
    
    return {"message": "Feedback recorded", "new_success_rate": new_success_rate}

# Helper function
def calculate_confidence(page_context: Dict[str, Any], variation: Dict[str, Any]) -> float:
    """Calculate confidence score for skill-page match"""
    confidence = 0.0
    total_checks = 0
    
    # Check if selectors exist on page
    page_selectors = page_context.get("available_selectors", [])
    variation_selectors = [s["selector"] for s in variation.get("selectors", [])]
    
    if variation_selectors:
        matching_selectors = sum(
            1 for vs in variation_selectors if any(vs in ps for ps in page_selectors)
        )
        confidence += (matching_selectors / len(variation_selectors)) * 0.5
    
    # Check URL patterns
    page_url = page_context.get("url", "")
    if "url_patterns" in variation:
        url_match = any(
            pattern in page_url for pattern in variation.get("url_patterns", [])
        )
        if url_match:
            confidence += 0.3
    
    # Check DOM structure similarity
    page_structure = page_context.get("dom_structure", {})
    if "expected_structure" in variation:
        structure_match = compare_structures(
            page_structure,
            variation["expected_structure"]
        )
        confidence += structure_match * 0.2
    
    return min(confidence, 1.0)

def compare_structures(struct1: Dict, struct2: Dict) -> float:
    """Compare two DOM structures and return similarity score"""
    # Simple implementation - can be enhanced
    common_keys = set(struct1.keys()) & set(struct2.keys())
    if not struct2:
        return 0.0
    return len(common_keys) / len(struct2.keys())
