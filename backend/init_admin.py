"""
Script to create initial super admin user
Run: python init_admin.py
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import os
from dotenv import load_dotenv
from pathlib import Path
from datetime import datetime, timezone
import uuid

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_admin():
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    # Check if admin exists
    existing_admin = await db.users.find_one({"email": "admin@smartwebhelper.com"})
    
    if existing_admin:
        print("✓ Admin user already exists")
        print(f"  Email: admin@smartwebhelper.com")
        return
    
    # Create admin user
    user_id = str(uuid.uuid4())
    hashed_password = pwd_context.hash("admin123")
    
    admin_doc = {
        "user_id": user_id,
        "email": "admin@smartwebhelper.com",
        "password": hashed_password,
        "full_name": "Super Admin",
        "is_admin": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(admin_doc)
    
    print("✓ Super admin user created successfully!")
    print(f"  Email: admin@smartwebhelper.com")
    print(f"  Password: admin123")
    print(f"  ⚠️  Please change the password after first login")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_admin())
