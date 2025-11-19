from fastapi import APIRouter, Depends, HTTPException, Body, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime
import uuid
import json
from motor.motor_asyncio import AsyncIOMotorDatabase
from auth import get_current_admin
from database import get_database

router = APIRouter(prefix="/api/skill-learner", tags=["skill-learner"])

# Active learning sessions
learning_sessions = {}

class LearningSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    skill_name: str
    category: str
    admin_id: str
    status: str = "active"  # active, paused, completed
    start_time: datetime = Field(default_factory=datetime.utcnow)
    recorded_steps: List[Dict[str, Any]] = []
    page_context: Dict[str, Any] = {}
    questions_asked: List[Dict[str, Any]] = []
    user_responses: List[Dict[str, Any]] = []

class StartLearningRequest(BaseModel):
    skill_name: str
    category: str
    description: str
    target_url: Optional[str] = None

class LearningStep(BaseModel):
    action_type: str  # click, type, wait, verify
    element: Dict[str, Any]
    value: Optional[str] = None
    description: str
    screenshot: Optional[str] = None
    success: bool = True

class LearningQuestion(BaseModel):
    question: str
    options: Optional[List[str]] = None
    step_context: Dict[str, Any]

@router.post("/start")
async def start_learning_session(
    request: StartLearningRequest,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Start a new skill learning session"""
    session = LearningSession(
        skill_name=request.skill_name,
        category=request.category,
        admin_id=current_user["user_id"]
    )
    
    # Store session
    learning_sessions[session.id] = session
    
    # Create initial skill record
    skill_data = {
        "id": str(uuid.uuid4()),
        "name": request.skill_name,
        "category": request.category,
        "description": request.description,
        "tags": [],
        "variations": [],
        "total_usage": 0,
        "overall_success_rate": 0.0,
        "training_examples": [],
        "is_active": False,  # Inactive until training complete
        "created_by": current_user["user_id"],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "learning_session_id": session.id
    }
    
    await db.skills.insert_one(skill_data)
    
    return {
        "session_id": session.id,
        "skill_id": skill_data["id"],
        "message": "Learning session started. Please demonstrate the skill in the browser.",
        "instructions": [
            "Navigate to the target page",
            "Perform the actions for this skill",
            "The agent will record and learn from your actions",
            "You'll be asked clarifying questions",
            "Complete the session when done"
        ]
    }

@router.get("/session/{session_id}")
async def get_learning_session(
    session_id: str,
    current_user: dict = Depends(get_current_admin)
):
    """Get current learning session status"""
    if session_id not in learning_sessions:
        raise HTTPException(status_code=404, detail="Learning session not found")
    
    session = learning_sessions[session_id]
    
    if session.admin_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return session.dict()

@router.post("/session/{session_id}/record-step")
async def record_learning_step(
    session_id: str,
    step: LearningStep,
    current_user: dict = Depends(get_current_admin)
):
    """Record a step in the learning session"""
    if session_id not in learning_sessions:
        raise HTTPException(status_code=404, detail="Learning session not found")
    
    session = learning_sessions[session_id]
    
    if session.admin_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Add step to session
    step_data = step.dict()
    step_data["timestamp"] = datetime.utcnow().isoformat()
    step_data["step_number"] = len(session.recorded_steps) + 1
    
    session.recorded_steps.append(step_data)
    
    # Analyze step and generate intelligent questions
    questions = generate_clarifying_questions(step_data, session)
    
    return {
        "message": "Step recorded",
        "step_number": step_data["step_number"],
        "questions": questions
    }

@router.post("/session/{session_id}/answer")
async def answer_question(
    session_id: str,
    answer: Dict[str, Any] = Body(...),
    current_user: dict = Depends(get_current_admin)
):
    """Answer a clarifying question during learning"""
    if session_id not in learning_sessions:
        raise HTTPException(status_code=404, detail="Learning session not found")
    
    session = learning_sessions[session_id]
    
    if session.admin_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Store response
    response_data = {
        "timestamp": datetime.utcnow().isoformat(),
        "question_id": answer.get("question_id"),
        "answer": answer.get("answer"),
        "context": answer.get("context", {})
    }
    
    session.user_responses.append(response_data)
    
    return {"message": "Answer recorded", "next_step": "Continue demonstration"}

@router.post("/session/{session_id}/set-context")
async def set_page_context(
    session_id: str,
    context: Dict[str, Any] = Body(...),
    current_user: dict = Depends(get_current_admin)
):
    """Update page context during learning"""
    if session_id not in learning_sessions:
        raise HTTPException(status_code=404, detail="Learning session not found")
    
    session = learning_sessions[session_id]
    session.page_context = context
    
    return {"message": "Context updated"}

@router.post("/session/{session_id}/complete")
async def complete_learning_session(
    session_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Complete learning session and generate skill variations"""
    if session_id not in learning_sessions:
        raise HTTPException(status_code=404, detail="Learning session not found")
    
    session = learning_sessions[session_id]
    
    if session.admin_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Mark session as completed
    session.status = "completed"
    
    # Generate skill variation from recorded steps
    variation = generate_skill_variation(session)
    
    # Find the skill and add variation
    skill = await db.skills.find_one({"learning_session_id": session_id})
    
    if skill:
        await db.skills.update_one(
            {"id": skill["id"]},
            {
                "$push": {"variations": variation},
                "$set": {
                    "is_active": True,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        # Clean up session
        del learning_sessions[session_id]
        
        return {
            "message": "Learning session completed successfully",
            "skill_id": skill["id"],
            "variation": variation,
            "summary": {
                "steps_recorded": len(session.recorded_steps),
                "questions_asked": len(session.questions_asked),
                "duration": (datetime.utcnow() - session.start_time).total_seconds()
            }
        }
    else:
        raise HTTPException(status_code=404, detail="Associated skill not found")

@router.post("/session/{session_id}/pause")
async def pause_learning_session(
    session_id: str,
    current_user: dict = Depends(get_current_admin)
):
    """Pause a learning session"""
    if session_id not in learning_sessions:
        raise HTTPException(status_code=404, detail="Learning session not found")
    
    session = learning_sessions[session_id]
    session.status = "paused"
    
    return {"message": "Learning session paused"}

@router.post("/session/{session_id}/resume")
async def resume_learning_session(
    session_id: str,
    current_user: dict = Depends(get_current_admin)
):
    """Resume a paused learning session"""
    if session_id not in learning_sessions:
        raise HTTPException(status_code=404, detail="Learning session not found")
    
    session = learning_sessions[session_id]
    session.status = "active"
    
    return {"message": "Learning session resumed"}

@router.delete("/session/{session_id}")
async def cancel_learning_session(
    session_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: dict = Depends(get_current_admin)
):
    """Cancel and delete a learning session"""
    if session_id not in learning_sessions:
        raise HTTPException(status_code=404, detail="Learning session not found")
    
    session = learning_sessions[session_id]
    
    if session.admin_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Remove associated skill if it exists
    await db.skills.delete_many({"learning_session_id": session_id})
    
    # Clean up session
    del learning_sessions[session_id]
    
    return {"message": "Learning session cancelled"}

# WebSocket for real-time learning
@router.websocket("/ws/{session_id}")
async def learning_websocket(websocket: WebSocket, session_id: str):
    """WebSocket endpoint for real-time learning communication"""
    await websocket.accept()
    
    try:
        while True:
            # Receive message from client
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message["type"] == "step":
                # Process learning step
                response = {
                    "type": "acknowledgment",
                    "message": "Step recorded",
                    "step_number": len(learning_sessions.get(session_id, {}).get("recorded_steps", [])) + 1
                }
                await websocket.send_json(response)
                
            elif message["type"] == "question":
                # Ask clarifying question
                await websocket.send_json(message)
                
            elif message["type"] == "answer":
                # Process answer
                response = {
                    "type": "acknowledgment",
                    "message": "Answer recorded"
                }
                await websocket.send_json(response)
                
    except WebSocketDisconnect:
        print(f"WebSocket disconnected for session {session_id}")

# Helper Functions

def generate_clarifying_questions(step: Dict[str, Any], session: LearningSession) -> List[Dict[str, Any]]:
    """Generate intelligent clarifying questions based on the recorded step"""
    questions = []
    
    # Question about element identification strategy
    if step["action_type"] in ["click", "type"]:
        questions.append({
            "id": str(uuid.uuid4()),
            "type": "selector_preference",
            "question": f"Which attribute should be prioritized for finding this {step['element'].get('tagName', 'element')}?",
            "options": ["ID", "Class", "Name", "ARIA Label", "Text Content", "XPath"],
            "context": {
                "element": step["element"],
                "step_number": step.get("step_number")
            }
        })
    
    # Question about action importance
    if len(session.recorded_steps) > 0:
        questions.append({
            "id": str(uuid.uuid4()),
            "type": "importance",
            "question": "How critical is this step for the skill?",
            "options": ["Essential", "Important", "Optional"],
            "context": {
                "step_number": step.get("step_number")
            }
        })
    
    # Question about variations
    if step["action_type"] == "type":
        questions.append({
            "id": str(uuid.uuid4()),
            "type": "variation",
            "question": "Should this value be dynamic (user-provided) or fixed?",
            "options": ["Dynamic (variable)", "Fixed (always this value)", "Either"],
            "context": {
                "value": step.get("value"),
                "step_number": step.get("step_number")
            }
        })
    
    # Question about error handling
    questions.append({
        "id": str(uuid.uuid4()),
        "type": "error_handling",
        "question": "What should happen if this step fails?",
        "options": [
            "Retry with different selector",
            "Ask user for help",
            "Skip and continue",
            "Stop execution"
        ],
        "context": {
            "step_number": step.get("step_number")
        }
    })
    
    return questions

def generate_skill_variation(session: LearningSession) -> Dict[str, Any]:
    """Generate a skill variation from learning session data"""
    
    # Extract selectors from recorded steps
    selectors = []
    actions = []
    
    for step in session.recorded_steps:
        # Create selector from element
        element = step["element"]
        selector_info = {
            "type": step["action_type"],
            "selector": generate_best_selector(element),
            "priority": get_selector_priority(step, session.user_responses),
            "fallbacks": generate_fallback_selectors(element)
        }
        selectors.append(selector_info)
        
        # Create action from step
        action = {
            "type": step["action_type"],
            "selector_index": len(selectors) - 1,
            "value": step.get("value"),
            "description": step["description"],
            "error_handling": get_error_handling_strategy(step, session.user_responses),
            "wait_after": 1000  # Default wait time
        }
        actions.append(action)
    
    variation = {
        "id": str(uuid.uuid4()),
        "name": f"{session.skill_name} - Variation 1",
        "description": f"Learned from admin demonstration on {datetime.utcnow().strftime('%Y-%m-%d')}",
        "selectors": selectors,
        "actions": actions,
        "success_rate": 0.0,
        "usage_count": 0,
        "last_used": None,
        "created_at": datetime.utcnow(),
        "url_patterns": [session.page_context.get("url", "")],
        "expected_structure": extract_dom_structure(session.page_context)
    }
    
    return variation

def generate_best_selector(element: Dict[str, Any]) -> str:
    """Generate the best selector for an element"""
    # Priority: ID > data-testid > aria-label > name > class > xpath
    if element.get("id"):
        return f"#{element['id']}"
    if element.get("data-testid"):
        return f"[data-testid='{element['data-testid']}']"
    if element.get("aria-label"):
        return f"[aria-label='{element['aria-label']}']"
    if element.get("name"):
        return f"[name='{element['name']}']"
    if element.get("class"):
        classes = element["class"].split()[:2]  # Use first 2 classes
        return f"{element.get('tagName', 'div').lower()}.{'.'.join(classes)}"
    # Fallback to XPath or CSS path
    return element.get("xpath", element.get("cssPath", ""))\n\ndef generate_fallback_selectors(element: Dict[str, Any]) -> List[str]:\n    \"\"\"Generate fallback selectors for an element\"\"\"\n    fallbacks = []\n    \n    if element.get(\"id\"):\n        fallbacks.append(f\"#{element['id']}\")\n    if element.get(\"data-testid\"):\n        fallbacks.append(f\"[data-testid='{element['data-testid']}']\")\n    if element.get(\"aria-label\"):\n        fallbacks.append(f\"[aria-label='{element['aria-label']}']\")\n    if element.get(\"name\"):\n        fallbacks.append(f\"[name='{element['name']}']\")\n    if element.get(\"text\"):\n        text = element[\"text\"][:30]  # Truncate long text\n        fallbacks.append(f\":contains('{text}')\")\n    if element.get(\"xpath\"):\n        fallbacks.append(element[\"xpath\"])\n    \n    return fallbacks

def get_selector_priority(step: Dict[str, Any], responses: List[Dict[str, Any]]) -> str:
    \"\"\"Determine selector priority from user responses\"\"\"\n    # Find relevant response\n    for response in responses:\n        if response.get(\"context\", {}).get(\"step_number\") == step.get(\"step_number\"):\n            if \"selector\" in response.get(\"answer\", \"\").lower():\n                return response[\"answer\"]\n    \n    return \"auto\"  # Default to automatic selection

def get_error_handling_strategy(step: Dict[str, Any], responses: List[Dict[str, Any]]) -> str:
    \"\"\"Determine error handling strategy from user responses\"\"\"\n    for response in responses:\n        if (response.get(\"context\", {}).get(\"step_number\") == step.get(\"step_number\") \n            and \"error\" in str(response.get(\"question_id\", \"\")).lower()):\n            return response.get(\"answer\", \"retry\")\n    \n    return \"retry\"  # Default strategy

def extract_dom_structure(page_context: Dict[str, Any]) -> Dict[str, Any]:\n    \"\"\"Extract relevant DOM structure from page context\"\"\"\n    return {\n        \"forms\": page_context.get(\"forms\", []),\n        \"buttons\": page_context.get(\"buttons\", []),\n        \"inputs\": page_context.get(\"inputs\", []),\n        \"links\": page_context.get(\"links\", [])\n    }
