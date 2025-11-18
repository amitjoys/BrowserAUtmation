from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
import uuid
import os
from groq import Groq
from exa_py import Exa
import json
from auth import get_current_user

orchestrator_router = APIRouter()

# Initialize AI clients
groq_client = Groq(api_key=os.environ.get('GROQ_API_KEY', ''))
exa_client = Exa(api_key=os.environ.get('EXA_API_KEY', ''))

# Models
class NaturalLanguageRequest(BaseModel):
    instruction: str
    url: str
    context: Optional[Dict[str, Any]] = {}

class ActionPlan(BaseModel):
    plan_id: str
    instruction: str
    steps: List[Dict[str, Any]]
    confidence: float
    created_at: str

class ExecuteNLRequest(BaseModel):
    instruction: str
    url: str
    save_as_automation: bool = False
    automation_name: Optional[str] = None

# Parlant.io-inspired AI Architecture
class AIOrchestrator:
    """Reliable and predictable LLM orchestration with validation and retry logic"""
    
    def __init__(self):
        self.max_retries = 3
        self.model = "llama-3.3-70b-versatile"
    
    async def plan_actions(self, instruction: str, url: str, context: Dict = {}) -> Dict[str, Any]:
        """Generate action plan from natural language instruction with retry logic"""
        
        system_prompt = """You are an expert browser automation assistant. Convert natural language instructions into structured action plans.

Your response must be valid JSON with this exact structure:
{
  "steps": [
    {
      "action": "navigate|click|type|wait|scroll|extract",
      "selector": "CSS selector or XPath",
      "value": "text to type or data to extract",
      "description": "human readable description"
    }
  ],
  "reasoning": "explanation of the plan",
  "confidence": 0.0-1.0
}

Available actions:
- navigate: Go to URL
- click: Click element
- type: Type text into element
- wait: Wait for element or time
- scroll: Scroll page
- extract: Extract data from element

Be specific with selectors. Use data-testid, id, or descriptive CSS selectors."""

        user_prompt = f"""URL: {url}
Instruction: {instruction}
Context: {json.dumps(context)}

Generate a detailed action plan."""

        for attempt in range(self.max_retries):
            try:
                response = groq_client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    temperature=0.3,
                    max_tokens=2000
                )
                
                content = response.choices[0].message.content.strip()
                
                # Extract JSON if wrapped in markdown
                if "```json" in content:
                    content = content.split("```json")[1].split("```")[0].strip()
                elif "```" in content:
                    content = content.split("```")[1].split("```")[0].strip()
                
                plan = json.loads(content)
                
                # Validate plan structure
                if not isinstance(plan.get("steps"), list) or len(plan["steps"]) == 0:
                    raise ValueError("Invalid plan structure: missing or empty steps")
                
                # Validate each step
                for step in plan["steps"]:
                    if "action" not in step:
                        raise ValueError("Step missing 'action' field")
                
                return plan
                
            except json.JSONDecodeError as e:
                if attempt == self.max_retries - 1:
                    raise HTTPException(status_code=500, detail=f"Failed to parse AI response after {self.max_retries} attempts")
            except Exception as e:
                if attempt == self.max_retries - 1:
                    raise HTTPException(status_code=500, detail=f"AI planning failed: {str(e)}")
        
        raise HTTPException(status_code=500, detail="Failed to generate action plan")
    
    async def enhance_with_research(self, instruction: str, url: str) -> Dict[str, Any]:
        """Use Exa.ai to research and enhance understanding of the task"""
        try:
            # Search for relevant information
            search_results = exa_client.search_and_contents(
                query=f"{instruction} site automation tutorial",
                num_results=3,
                text=True
            )
            
            context = {
                "research": [
                    {
                        "title": result.title,
                        "url": result.url,
                        "snippet": result.text[:200] if result.text else ""
                    }
                    for result in search_results.results
                ]
            }
            
            return context
        except Exception as e:
            # Research is optional, don't fail if it doesn't work
            return {"research": [], "error": str(e)}
    
    async def validate_plan(self, plan: Dict[str, Any]) -> bool:
        """Validate action plan for safety and feasibility"""
        
        # Check for dangerous patterns
        dangerous_keywords = ["delete", "drop", "truncate", "sudo", "rm -rf"]
        
        plan_str = json.dumps(plan).lower()
        for keyword in dangerous_keywords:
            if keyword in plan_str:
                return False
        
        # Validate step structure
        valid_actions = ["navigate", "click", "type", "wait", "scroll", "extract", "hover"]
        
        for step in plan.get("steps", []):
            if step.get("action") not in valid_actions:
                return False
        
        return True

orchestrator = AIOrchestrator()

# Routes
@orchestrator_router.post("/plan", response_model=ActionPlan)
async def generate_action_plan(
    request: NaturalLanguageRequest,
    current_user: dict = Depends(get_current_user)
):
    """Generate action plan from natural language instruction"""
    from server import db
    
    # Enhance with research if needed
    research_context = await orchestrator.enhance_with_research(
        request.instruction, request.url
    )
    
    # Merge contexts
    full_context = {**request.context, **research_context}
    
    # Generate plan
    plan = await orchestrator.plan_actions(
        request.instruction, request.url, full_context
    )
    
    # Validate plan
    if not await orchestrator.validate_plan(plan):
        raise HTTPException(status_code=400, detail="Generated plan failed safety validation")
    
    plan_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    plan_doc = {
        "plan_id": plan_id,
        "user_id": current_user["user_id"],
        "instruction": request.instruction,
        "url": request.url,
        "steps": plan["steps"],
        "reasoning": plan.get("reasoning", ""),
        "confidence": plan.get("confidence", 0.8),
        "research_context": research_context,
        "created_at": now
    }
    
    await db.action_plans.insert_one(plan_doc)
    
    return ActionPlan(
        plan_id=plan_id,
        instruction=request.instruction,
        steps=plan["steps"],
        confidence=plan.get("confidence", 0.8),
        created_at=now
    )

@orchestrator_router.post("/execute-nl")
async def execute_natural_language(
    request: ExecuteNLRequest,
    current_user: dict = Depends(get_current_user)
):
    """Execute natural language instruction and optionally save as automation"""
    from server import db
    
    # Generate plan
    plan = await orchestrator.plan_actions(request.instruction, request.url, {})
    
    # Validate plan
    if not await orchestrator.validate_plan(plan):
        raise HTTPException(status_code=400, detail="Generated plan failed safety validation")
    
    execution_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Save execution record
    execution_doc = {
        "execution_id": execution_id,
        "user_id": current_user["user_id"],
        "instruction": request.instruction,
        "url": request.url,
        "steps": plan["steps"],
        "status": "queued",
        "started_at": now,
        "completed_at": None,
        "result": None
    }
    
    await db.nl_executions.insert_one(execution_doc)
    
    # Save as automation if requested
    automation_id = None
    if request.save_as_automation:
        automation_id = str(uuid.uuid4())
        automation_name = request.automation_name or f"Automation: {request.instruction[:50]}"
        
        automation_doc = {
            "automation_id": automation_id,
            "user_id": current_user["user_id"],
            "name": automation_name,
            "description": f"Created from natural language: {request.instruction}",
            "target_url": request.url,
            "steps": plan["steps"],
            "tags": ["ai-generated", "natural-language"],
            "is_active": True,
            "execution_count": 0,
            "last_executed": None,
            "created_at": now,
            "updated_at": now
        }
        
        await db.automations.insert_one(automation_doc)
    
    return {
        "execution_id": execution_id,
        "status": "queued",
        "steps": plan["steps"],
        "automation_id": automation_id,
        "message": "Natural language instruction converted to action plan"
    }

@orchestrator_router.get("/plans")
async def list_action_plans(
    skip: int = 0,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """List all action plans for current user"""
    from server import db
    
    plans = await db.action_plans.find(
        {"user_id": current_user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    return plans
