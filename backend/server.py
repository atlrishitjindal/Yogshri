from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import uuid
import secrets
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from contextlib import asynccontextmanager

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'yoga_studio')]

JWT_ALGORITHM = "HS256"

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

# Password helpers
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

# JWT helpers
def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {"sub": user_id, "email": email, "role": role, "exp": datetime.now(timezone.utc) + timedelta(minutes=60), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

# Auth dependency
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Pydantic Models
class RegisterInput(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "student"

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class ClassCreate(BaseModel):
    title: str
    category: str
    description: str
    duration: int
    difficulty: str
    image_url: Optional[str] = None

class ScheduleCreate(BaseModel):
    class_id: str
    date: str
    start_time: str
    end_time: str
    max_capacity: int = 20

class BookingCreate(BaseModel):
    schedule_id: str

class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None

class SubscriptionCreate(BaseModel):
    plan: str

class PlanUpdate(BaseModel):
    name: str
    price: float
    features: List[str]
    is_popular: bool = False

# Seed data
async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@glostudio.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "bio": "Platform Administrator",
            "avatar": "",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin seeded: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

async def seed_data():
    # Seed subscription plans
    plans_count = await db.subscription_plans.count_documents({})
    if plans_count == 0:
        await db.subscription_plans.insert_many([
            {"plan_id": "basic", "name": "Basic", "price": 9.99, "features": ["5 classes/month", "Basic class access", "Community forum"], "is_popular": False},
            {"plan_id": "pro", "name": "Pro", "price": 19.99, "features": ["Unlimited classes", "All categories", "AI Coach access", "Priority booking"], "is_popular": True},
            {"plan_id": "premium", "name": "Premium", "price": 39.99, "features": ["Everything in Pro", "1-on-1 sessions", "Custom programs", "Offline access"], "is_popular": False}
        ])

    # Seed instructor
    instructor = await db.users.find_one({"email": "maya@glostudio.com"})
    if not instructor:
        result = await db.users.insert_one({
            "email": "maya@glostudio.com",
            "password_hash": hash_password("Instructor@123"),
            "name": "Maya Chen",
            "role": "instructor",
            "bio": "Certified yoga instructor with 10+ years of experience in Vinyasa and Hatha yoga.",
            "avatar": "https://images.unsplash.com/photo-1589860518300-9eac95f784d9?w=200",
            "specialties": ["Vinyasa", "Hatha", "Meditation"],
            "approved": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        instructor_id = str(result.inserted_id)

        # Seed classes
        classes_data = [
            {"title": "Morning Vinyasa Flow", "category": "Vinyasa", "description": "Start your day with an energizing flow that builds heat and flexibility.", "duration": 60, "difficulty": "Intermediate", "image_url": "https://images.unsplash.com/photo-1588286840104-8957b019727f?w=600", "instructor_id": instructor_id, "instructor_name": "Maya Chen", "created_at": datetime.now(timezone.utc).isoformat()},
            {"title": "Gentle Hatha", "category": "Hatha", "description": "A slower-paced class focusing on alignment and breath.", "duration": 45, "difficulty": "Beginner", "image_url": "https://images.unsplash.com/photo-1616279969096-54b228f5f103?w=600", "instructor_id": instructor_id, "instructor_name": "Maya Chen", "created_at": datetime.now(timezone.utc).isoformat()},
            {"title": "Deep Meditation", "category": "Meditation", "description": "Find inner peace with guided meditation and breathwork.", "duration": 30, "difficulty": "All Levels", "image_url": "https://images.unsplash.com/photo-1765278653685-ccbb6fe9e7ab?w=600", "instructor_id": instructor_id, "instructor_name": "Maya Chen", "created_at": datetime.now(timezone.utc).isoformat()},
            {"title": "Power Yoga", "category": "Power", "description": "Build strength and endurance with challenging sequences.", "duration": 75, "difficulty": "Advanced", "image_url": "https://images.unsplash.com/photo-1588286840104-8957b019727f?w=600", "instructor_id": instructor_id, "instructor_name": "Maya Chen", "created_at": datetime.now(timezone.utc).isoformat()},
            {"title": "Yin & Restore", "category": "Yin", "description": "Deep stretches held for longer to release tension and restore balance.", "duration": 60, "difficulty": "Beginner", "image_url": "https://images.unsplash.com/photo-1616279969096-54b228f5f103?w=600", "instructor_id": instructor_id, "instructor_name": "Maya Chen", "created_at": datetime.now(timezone.utc).isoformat()},
            {"title": "Flexibility Focus", "category": "Flexibility", "description": "Improve your range of motion with targeted stretching sequences.", "duration": 45, "difficulty": "Intermediate", "image_url": "https://images.unsplash.com/photo-1765278653685-ccbb6fe9e7ab?w=600", "instructor_id": instructor_id, "instructor_name": "Maya Chen", "created_at": datetime.now(timezone.utc).isoformat()},
        ]
        inserted = await db.classes.insert_many(classes_data)

        # Seed schedules for the next 14 days
        now = datetime.now(timezone.utc)
        schedules = []
        for i, cls in enumerate(inserted.inserted_ids):
            for day_offset in range(1, 8):
                schedule_date = (now + timedelta(days=day_offset)).strftime("%Y-%m-%d")
                hour = 7 + (i * 2) % 12
                schedules.append({
                    "class_id": str(cls),
                    "instructor_id": instructor_id,
                    "date": schedule_date,
                    "start_time": f"{hour:02d}:00",
                    "end_time": f"{hour + 1:02d}:00",
                    "max_capacity": 20,
                    "booked_count": 0,
                    "created_at": datetime.now(timezone.utc).isoformat()
                })
        if schedules:
            await db.schedules.insert_many(schedules)

    # Seed test student
    student = await db.users.find_one({"email": "student@glostudio.com"})
    if not student:
        await db.users.insert_one({
            "email": "student@glostudio.com",
            "password_hash": hash_password("Student@123"),
            "name": "Alex Johnson",
            "role": "student",
            "bio": "Yoga enthusiast looking to deepen my practice.",
            "avatar": "",
            "created_at": datetime.now(timezone.utc).isoformat()
        })

# App lifecycle
@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.classes.create_index("category")
    await db.schedules.create_index([("class_id", 1), ("date", 1)])
    await db.bookings.create_index([("user_id", 1), ("schedule_id", 1)], unique=True)
    await seed_admin()
    await seed_data()
    logger.info("Database initialized and seeded")
    yield
    client.close()

app = FastAPI(lifespan=lifespan)
api_router = APIRouter(prefix="/api")

# ─── AUTH ROUTES ───
@api_router.post("/auth/register")
async def register(data: RegisterInput, response: Response):
    email = data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    if len(data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    user_doc = {
        "email": email,
        "password_hash": hash_password(data.password),
        "name": data.name,
        "role": data.role if data.role in ["student", "instructor"] else "student",
        "bio": "",
        "avatar": "",
        "approved": True if data.role == "student" else False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    access_token = create_access_token(user_id, email, user_doc["role"])
    refresh_token = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"id": user_id, "email": email, "name": data.name, "role": user_doc["role"], "token": access_token}

@api_router.post("/auth/login")
async def login(data: LoginInput, request: Request, response: Response):
    email = data.email.lower()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"
    # Check brute force
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= 5:
        lockout_until = attempt.get("locked_until")
        if lockout_until and datetime.now(timezone.utc) < datetime.fromisoformat(lockout_until):
            raise HTTPException(status_code=429, detail="Too many attempts. Try again in 15 minutes.")
        else:
            await db.login_attempts.delete_one({"identifier": identifier})

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"locked_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()}},
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")

    await db.login_attempts.delete_one({"identifier": identifier})
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email, user["role"])
    refresh_token = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"id": user_id, "email": email, "name": user["name"], "role": user["role"], "token": access_token}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return user

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user_id = str(user["_id"])
        access_token = create_access_token(user_id, user["email"], user["role"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
        return {"token": access_token}
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# ─── CLASSES ROUTES ───
@api_router.get("/classes")
async def get_classes(category: Optional[str] = None, difficulty: Optional[str] = None, search: Optional[str] = None):
    query = {}
    if category and category != "All":
        query["category"] = category
    if difficulty and difficulty != "All":
        query["difficulty"] = difficulty
    if search:
        query["title"] = {"$regex": search, "$options": "i"}
    classes = await db.classes.find(query).to_list(100)
    for c in classes:
        c["id"] = str(c.pop("_id"))
    return classes

@api_router.get("/classes/{class_id}")
async def get_class(class_id: str):
    cls = await db.classes.find_one({"_id": ObjectId(class_id)})
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    cls["id"] = str(cls.pop("_id"))
    return cls

@api_router.post("/classes")
async def create_class(data: ClassCreate, user: dict = Depends(get_current_user)):
    if user["role"] not in ["instructor", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    doc = data.dict()
    doc["instructor_id"] = user["_id"]
    doc["instructor_name"] = user["name"]
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.classes.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@api_router.get("/categories")
async def get_categories():
    categories = await db.classes.distinct("category")
    return ["All"] + categories

# ─── SCHEDULES ROUTES ───
@api_router.get("/schedules")
async def get_schedules(class_id: Optional[str] = None, date: Optional[str] = None, instructor_id: Optional[str] = None):
    query = {}
    if class_id:
        query["class_id"] = class_id
    if date:
        query["date"] = date
    if instructor_id:
        query["instructor_id"] = instructor_id
    schedules = await db.schedules.find(query).sort("date", 1).to_list(200)
    for s in schedules:
        s["id"] = str(s.pop("_id"))
        # Get class info
        cls = await db.classes.find_one({"_id": ObjectId(s["class_id"])})
        if cls:
            s["class_title"] = cls.get("title", "")
            s["class_category"] = cls.get("category", "")
            s["class_image"] = cls.get("image_url", "")
            s["class_duration"] = cls.get("duration", 0)
            s["class_difficulty"] = cls.get("difficulty", "")
    return schedules

@api_router.post("/schedules")
async def create_schedule(data: ScheduleCreate, user: dict = Depends(get_current_user)):
    if user["role"] not in ["instructor", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    doc = data.dict()
    doc["instructor_id"] = user["_id"]
    doc["booked_count"] = 0
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.schedules.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

# ─── BOOKINGS ROUTES ───
@api_router.post("/bookings")
async def create_booking(data: BookingCreate, user: dict = Depends(get_current_user)):
    schedule = await db.schedules.find_one({"_id": ObjectId(data.schedule_id)})
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    if schedule["booked_count"] >= schedule["max_capacity"]:
        raise HTTPException(status_code=400, detail="Class is fully booked")
    existing = await db.bookings.find_one({"user_id": user["_id"], "schedule_id": data.schedule_id, "status": "confirmed"})
    if existing:
        raise HTTPException(status_code=400, detail="Already booked for this session")
    cls = await db.classes.find_one({"_id": ObjectId(schedule["class_id"])})
    booking = {
        "user_id": user["_id"],
        "schedule_id": data.schedule_id,
        "class_id": schedule["class_id"],
        "class_title": cls["title"] if cls else "",
        "class_image": cls.get("image_url", "") if cls else "",
        "date": schedule["date"],
        "start_time": schedule["start_time"],
        "end_time": schedule["end_time"],
        "status": "confirmed",
        "booked_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.bookings.insert_one(booking)
    await db.schedules.update_one({"_id": ObjectId(data.schedule_id)}, {"$inc": {"booked_count": 1}})
    booking["id"] = str(result.inserted_id)
    booking.pop("_id", None)
    return booking

@api_router.get("/bookings")
async def get_bookings(user: dict = Depends(get_current_user)):
    bookings = await db.bookings.find({"user_id": user["_id"]}).sort("date", -1).to_list(100)
    for b in bookings:
        b["id"] = str(b.pop("_id"))
    return bookings

@api_router.put("/bookings/{booking_id}/cancel")
async def cancel_booking(booking_id: str, user: dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({"_id": ObjectId(booking_id), "user_id": user["_id"]})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking["status"] == "cancelled":
        raise HTTPException(status_code=400, detail="Already cancelled")
    await db.bookings.update_one({"_id": ObjectId(booking_id)}, {"$set": {"status": "cancelled"}})
    await db.schedules.update_one({"_id": ObjectId(booking["schedule_id"])}, {"$inc": {"booked_count": -1}})
    return {"message": "Booking cancelled"}

# ─── SUBSCRIPTIONS ROUTES ───
@api_router.get("/subscription-plans")
async def get_plans():
    plans = await db.subscription_plans.find({}, {"_id": 0}).to_list(10)
    return plans

@api_router.post("/subscriptions")
async def subscribe(data: SubscriptionCreate, user: dict = Depends(get_current_user)):
    plan = await db.subscription_plans.find_one({"plan_id": data.plan})
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    existing = await db.subscriptions.find_one({"user_id": user["_id"], "status": "active"})
    if existing:
        await db.subscriptions.update_one({"_id": existing["_id"]}, {"$set": {"status": "expired"}})
    sub = {
        "user_id": user["_id"],
        "plan": data.plan,
        "plan_name": plan["name"],
        "price": plan["price"],
        "status": "active",
        "started_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    }
    result = await db.subscriptions.insert_one(sub)
    sub["id"] = str(result.inserted_id)
    sub.pop("_id", None)
    return sub

@api_router.get("/subscriptions/me")
async def get_my_subscription(user: dict = Depends(get_current_user)):
    sub = await db.subscriptions.find_one({"user_id": user["_id"], "status": "active"})
    if not sub:
        return {"plan": "none", "status": "inactive"}
    sub["id"] = str(sub.pop("_id"))
    return sub

# ─── AI CHAT ROUTES ───
@api_router.post("/chat")
async def chat(data: ChatMessage, user: dict = Depends(get_current_user)):
    session_id = data.session_id or str(uuid.uuid4())
    # Store user message
    await db.chat_history.update_one(
        {"user_id": user["_id"], "session_id": session_id},
        {"$push": {"messages": {"role": "user", "text": data.message, "timestamp": datetime.now(timezone.utc).isoformat()}},
         "$setOnInsert": {"created_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    # Get history for context
    chat_doc = await db.chat_history.find_one({"user_id": user["_id"], "session_id": session_id})
    history_msgs = chat_doc.get("messages", [])[-10:] if chat_doc else []

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        llm_key = os.environ.get("EMERGENT_LLM_KEY", "")
        chat_instance = LlmChat(
            api_key=llm_key,
            session_id=f"yoga-{user['_id']}-{session_id}",
            system_message="You are Glo, an expert AI Yoga Coach. You provide personalized yoga guidance, pose correction tips, daily yoga suggestions, meditation techniques, and wellness advice. Be warm, encouraging, and knowledgeable. Keep responses concise but helpful. Use emojis sparingly. If asked about medical conditions, always recommend consulting a healthcare professional."
        )
        chat_instance.with_model("openai", "gpt-5.2")
        # Build context from history
        context = ""
        for msg in history_msgs[:-1]:
            if msg["role"] == "user":
                context += f"User: {msg['text']}\n"
            else:
                context += f"Assistant: {msg['text']}\n"
        full_message = f"{context}User: {data.message}" if context else data.message
        user_msg = UserMessage(text=full_message)
        ai_response = await chat_instance.send_message(user_msg)
    except Exception as e:
        logger.error(f"AI chat error: {e}")
        ai_response = get_fallback_response(data.message)

    # Store AI response
    await db.chat_history.update_one(
        {"user_id": user["_id"], "session_id": session_id},
        {"$push": {"messages": {"role": "assistant", "text": ai_response, "timestamp": datetime.now(timezone.utc).isoformat()}}}
    )
    return {"response": ai_response, "session_id": session_id}

@api_router.get("/chat/history")
async def get_chat_history(user: dict = Depends(get_current_user)):
    sessions = await db.chat_history.find({"user_id": user["_id"]}).sort("created_at", -1).to_list(20)
    result = []
    for s in sessions:
        s["id"] = str(s.pop("_id"))
        result.append(s)
    return result

def get_fallback_response(message: str) -> str:
    msg_lower = message.lower()
    if any(w in msg_lower for w in ["pose", "asana", "posture"]):
        return "Great question about poses! Focus on alignment first - keep your spine long and shoulders relaxed. For any pose, listen to your body and never push through pain. Would you like tips for a specific pose?"
    elif any(w in msg_lower for w in ["meditat", "mindful", "calm"]):
        return "Meditation is wonderful for your practice! Start with just 5 minutes of focused breathing. Sit comfortably, close your eyes, and follow your breath. If your mind wanders, gently bring it back. Consistency matters more than duration."
    elif any(w in msg_lower for w in ["morning", "routine", "daily"]):
        return "A morning yoga routine can transform your day! Try: 5 min breathing, Cat-Cow stretches, Sun Salutations (3-5 rounds), Standing poses, and end with a brief Savasana. Start gentle and build up."
    elif any(w in msg_lower for w in ["stress", "anxiety", "relax"]):
        return "Yoga is excellent for stress relief. Try Child's Pose, Legs-Up-The-Wall, and gentle forward folds. Pair these with deep belly breathing (4 counts in, 6 counts out). Even 10 minutes can make a difference."
    elif any(w in msg_lower for w in ["beginner", "start", "new"]):
        return "Welcome to yoga! Start with beginner-friendly classes like Hatha or Gentle Flow. Focus on breathing and basic poses. Don't compare yourself to others - yoga is a personal journey. I'd recommend our Gentle Hatha class!"
    else:
        return "Namaste! I'm here to help with your yoga journey. I can assist with pose guidance, meditation tips, daily routines, stress relief techniques, and wellness advice. What would you like to explore?"

# ─── ADMIN ROUTES ───
@api_router.get("/admin/users")
async def admin_get_users(user: dict = Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    users = await db.users.find({}, {"password_hash": 0}).to_list(200)
    for u in users:
        u["id"] = str(u.pop("_id"))
    return users

@api_router.put("/admin/users/{user_id}/approve")
async def admin_approve_user(user_id: str, user: dict = Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"approved": True}})
    return {"message": "User approved"}

@api_router.get("/admin/analytics")
async def admin_analytics(user: dict = Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    total_users = await db.users.count_documents({})
    total_students = await db.users.count_documents({"role": "student"})
    total_instructors = await db.users.count_documents({"role": "instructor"})
    total_bookings = await db.bookings.count_documents({})
    active_subs = await db.subscriptions.count_documents({"status": "active"})
    total_classes = await db.classes.count_documents({})
    # Mock revenue
    revenue_data = []
    for i in range(6):
        month = (datetime.now(timezone.utc) - timedelta(days=30 * (5 - i))).strftime("%b")
        revenue_data.append({"month": month, "revenue": round(1000 + i * 500 + (i * 200), 2)})
    return {
        "total_users": total_users,
        "total_students": total_students,
        "total_instructors": total_instructors,
        "total_bookings": total_bookings,
        "active_subscriptions": active_subs,
        "total_classes": total_classes,
        "revenue_data": revenue_data,
        "monthly_revenue": sum(r["revenue"] for r in revenue_data[-1:])
    }

@api_router.put("/admin/plans/{plan_id}")
async def admin_update_plan(plan_id: str, data: PlanUpdate, user: dict = Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    await db.subscription_plans.update_one(
        {"plan_id": plan_id},
        {"$set": {"name": data.name, "price": data.price, "features": data.features, "is_popular": data.is_popular}}
    )
    return {"message": "Plan updated"}

# ─── INSTRUCTOR ROUTES ───
@api_router.get("/instructor/classes")
async def instructor_classes(user: dict = Depends(get_current_user)):
    if user["role"] not in ["instructor", "admin"]:
        raise HTTPException(status_code=403, detail="Instructor only")
    classes = await db.classes.find({"instructor_id": user["_id"]}).to_list(50)
    for c in classes:
        c["id"] = str(c.pop("_id"))
    return classes

@api_router.get("/instructor/bookings")
async def instructor_bookings(user: dict = Depends(get_current_user)):
    if user["role"] not in ["instructor", "admin"]:
        raise HTTPException(status_code=403, detail="Instructor only")
    classes = await db.classes.find({"instructor_id": user["_id"]}).to_list(50)
    class_ids = [str(c["_id"]) for c in classes]
    bookings = await db.bookings.find({"class_id": {"$in": class_ids}, "status": "confirmed"}).to_list(200)
    for b in bookings:
        b["id"] = str(b.pop("_id"))
        buser = await db.users.find_one({"_id": ObjectId(b["user_id"])}) if ObjectId.is_valid(b.get("user_id", "")) else None
        b["student_name"] = buser["name"] if buser else "Unknown"
    return bookings

# ─── PROFILE ROUTES ───
@api_router.put("/profile")
async def update_profile(request: Request, user: dict = Depends(get_current_user)):
    body = await request.json()
    allowed = {"name", "bio", "avatar"}
    updates = {k: v for k, v in body.items() if k in allowed}
    if updates:
        await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": updates})
    return {"message": "Profile updated"}

@api_router.get("/progress")
async def get_progress(user: dict = Depends(get_current_user)):
    total_bookings = await db.bookings.count_documents({"user_id": user["_id"], "status": "confirmed"})
    completed = await db.bookings.count_documents({
        "user_id": user["_id"],
        "status": "confirmed",
        "date": {"$lt": datetime.now(timezone.utc).strftime("%Y-%m-%d")}
    })
    categories = await db.bookings.aggregate([
        {"$match": {"user_id": user["_id"], "status": "confirmed"}},
        {"$lookup": {"from": "classes", "let": {"cid": "$class_id"}, "pipeline": [{"$match": {"$expr": {"$eq": [{"$toString": "$_id"}, "$$cid"]}}}], "as": "class_info"}},
        {"$unwind": {"path": "$class_info", "preserveNullAndEmptyArrays": True}},
        {"$group": {"_id": "$class_info.category", "count": {"$sum": 1}}}
    ]).to_list(20)
    streak = min(completed, 7)
    return {
        "total_sessions": total_bookings,
        "completed_sessions": completed,
        "streak_days": streak,
        "categories": [{"name": c["_id"] or "Other", "count": c["count"]} for c in categories],
        "minutes_practiced": completed * 45
    }

# ─── HEALTH CHECK ───
@api_router.get("/")
async def root():
    return {"message": "Glo Studio API", "status": "running"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
