"""
Backend API Tests for Glo Studio Yoga Platform
Tests: Health check, Auth (login/register), Classes, Schedules, Bookings, Subscriptions, AI Chat
"""
import pytest
import requests
import os

# Use public URL for testing
BASE_URL = "https://flow-wellness-5.preview.emergentagent.com"

@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def student_token(api_client):
    """Login as student and return token"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": "student@glostudio.com",
        "password": "Student@123"
    })
    if response.status_code == 200:
        return response.json().get("token")
    pytest.skip("Student login failed")

@pytest.fixture
def admin_token(api_client):
    """Login as admin and return token"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": "admin@glostudio.com",
        "password": "Admin@123"
    })
    if response.status_code == 200:
        return response.json().get("token")
    pytest.skip("Admin login failed")

# ─── HEALTH CHECK ───
class TestHealth:
    """Health check endpoint"""
    
    def test_api_health(self, api_client):
        """Test GET /api/ returns 200"""
        response = api_client.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert data["status"] == "running"
        print(f"✓ Health check passed: {data}")

# ─── AUTH TESTS ───
class TestAuth:
    """Authentication endpoints"""
    
    def test_login_student_success(self, api_client):
        """Test student login with correct credentials"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "student@glostudio.com",
            "password": "Student@123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "email" in data
        assert data["email"] == "student@glostudio.com"
        assert data["role"] == "student"
        print(f"✓ Student login successful: {data['email']}")
    
    def test_login_admin_success(self, api_client):
        """Test admin login with correct credentials"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@glostudio.com",
            "password": "Admin@123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["role"] == "admin"
        print(f"✓ Admin login successful: {data['email']}")
    
    def test_login_instructor_success(self, api_client):
        """Test instructor login"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "maya@glostudio.com",
            "password": "Instructor@123"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["role"] == "instructor"
        print(f"✓ Instructor login successful: {data['email']}")
    
    def test_login_invalid_credentials(self, api_client):
        """Test login with wrong password"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "student@glostudio.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials rejected correctly")
    
    def test_register_new_user(self, api_client):
        """Test registration and verify user exists"""
        import time
        email = f"test_newuser_{int(time.time())}@glostudio.com"
        
        # Register
        response = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email,
            "password": "Test@123",
            "name": "Test User",
            "role": "student"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["email"] == email.lower()  # Backend lowercases emails
        user_id = data["id"]
        
        # Verify by logging in
        login_response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": email,
            "password": "Test@123"
        })
        assert login_response.status_code == 200
        print(f"✓ Registration successful and verified: {email}")
    
    def test_register_duplicate_email(self, api_client):
        """Test registration with existing email"""
        response = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": "student@glostudio.com",
            "password": "Test@123",
            "name": "Duplicate",
            "role": "student"
        })
        assert response.status_code == 400
        assert "already registered" in response.json()["detail"].lower()
        print("✓ Duplicate email rejected correctly")
    
    def test_auth_me_with_token(self, api_client, student_token):
        """Test GET /auth/me with valid token"""
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {student_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "student@glostudio.com"
        print(f"✓ Auth /me endpoint working: {data['name']}")

# ─── CLASSES TESTS ───
class TestClasses:
    """Classes endpoints"""
    
    def test_get_all_classes(self, api_client):
        """Test GET /classes returns list"""
        response = api_client.get(f"{BASE_URL}/api/classes")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Verify structure
        first_class = data[0]
        assert "id" in first_class
        assert "title" in first_class
        assert "category" in first_class
        assert "duration" in first_class
        print(f"✓ Classes endpoint returned {len(data)} classes")
    
    def test_get_classes_by_category(self, api_client):
        """Test filtering classes by category"""
        response = api_client.get(f"{BASE_URL}/api/classes", params={"category": "Vinyasa"})
        assert response.status_code == 200
        data = response.json()
        for cls in data:
            assert cls["category"] == "Vinyasa"
        print(f"✓ Category filter working: {len(data)} Vinyasa classes")
    
    def test_get_classes_search(self, api_client):
        """Test search functionality"""
        response = api_client.get(f"{BASE_URL}/api/classes", params={"search": "Morning"})
        assert response.status_code == 200
        data = response.json()
        assert len(data) > 0
        assert any("Morning" in cls["title"] for cls in data)
        print(f"✓ Search working: found {len(data)} results for 'Morning'")
    
    def test_get_single_class(self, api_client):
        """Test GET /classes/{id}"""
        # First get all classes
        all_classes = api_client.get(f"{BASE_URL}/api/classes").json()
        class_id = all_classes[0]["id"]
        
        # Get single class
        response = api_client.get(f"{BASE_URL}/api/classes/{class_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == class_id
        assert "title" in data
        print(f"✓ Single class fetch working: {data['title']}")
    
    def test_get_categories(self, api_client):
        """Test GET /categories"""
        response = api_client.get(f"{BASE_URL}/api/categories")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert "All" in data
        print(f"✓ Categories endpoint: {data}")

# ─── SCHEDULES TESTS ───
class TestSchedules:
    """Schedules endpoints"""
    
    def test_get_schedules(self, api_client):
        """Test GET /schedules"""
        response = api_client.get(f"{BASE_URL}/api/schedules")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        if len(data) > 0:
            schedule = data[0]
            assert "id" in schedule
            assert "class_id" in schedule
            assert "date" in schedule
            assert "start_time" in schedule
        print(f"✓ Schedules endpoint returned {len(data)} schedules")
    
    def test_get_schedules_by_date(self, api_client):
        """Test filtering schedules by date"""
        from datetime import datetime, timedelta
        tomorrow = (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
        
        response = api_client.get(f"{BASE_URL}/api/schedules", params={"date": tomorrow})
        assert response.status_code == 200
        data = response.json()
        for schedule in data:
            assert schedule["date"] == tomorrow
        print(f"✓ Date filter working: {len(data)} schedules for {tomorrow}")

# ─── BOOKINGS TESTS ───
class TestBookings:
    """Bookings endpoints"""
    
    def test_get_my_bookings(self, api_client, student_token):
        """Test GET /bookings (requires auth)"""
        response = api_client.get(
            f"{BASE_URL}/api/bookings",
            headers={"Authorization": f"Bearer {student_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Bookings endpoint returned {len(data)} bookings")
    
    def test_create_booking_and_verify(self, api_client, student_token):
        """Test POST /bookings and verify it persists"""
        # Get available schedule
        schedules = api_client.get(f"{BASE_URL}/api/schedules").json()
        if len(schedules) == 0:
            pytest.skip("No schedules available")
        
        schedule_id = schedules[0]["id"]
        
        # Create booking
        response = api_client.post(
            f"{BASE_URL}/api/bookings",
            json={"schedule_id": schedule_id},
            headers={"Authorization": f"Bearer {student_token}"}
        )
        
        # May fail if already booked, that's ok
        if response.status_code == 400 and "Already booked" in response.json().get("detail", ""):
            print("✓ Booking already exists (expected)")
            return
        
        assert response.status_code == 200
        booking_data = response.json()
        assert "id" in booking_data
        booking_id = booking_data["id"]
        
        # Verify booking persists
        get_response = api_client.get(
            f"{BASE_URL}/api/bookings",
            headers={"Authorization": f"Bearer {student_token}"}
        )
        assert get_response.status_code == 200
        bookings = get_response.json()
        assert any(b["id"] == booking_id for b in bookings)
        print(f"✓ Booking created and verified: {booking_id}")

# ─── SUBSCRIPTIONS TESTS ───
class TestSubscriptions:
    """Subscription endpoints"""
    
    def test_get_subscription_plans(self, api_client):
        """Test GET /subscription-plans"""
        response = api_client.get(f"{BASE_URL}/api/subscription-plans")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 3  # Basic, Pro, Premium
        
        # Verify structure
        for plan in data:
            assert "plan_id" in plan
            assert "name" in plan
            assert "price" in plan
            assert "features" in plan
        print(f"✓ Subscription plans: {[p['name'] for p in data]}")
    
    def test_get_my_subscription(self, api_client, student_token):
        """Test GET /subscriptions/me"""
        response = api_client.get(
            f"{BASE_URL}/api/subscriptions/me",
            headers={"Authorization": f"Bearer {student_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "plan" in data
        print(f"✓ My subscription: {data.get('plan', 'none')}")

# ─── AI CHAT TESTS ───
class TestAIChat:
    """AI Chat endpoints"""
    
    def test_chat_endpoint(self, api_client, student_token):
        """Test POST /chat"""
        response = api_client.post(
            f"{BASE_URL}/api/chat",
            json={"message": "Hello, suggest a morning routine"},
            headers={"Authorization": f"Bearer {student_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "response" in data
        assert "session_id" in data
        assert len(data["response"]) > 0
        print(f"✓ AI Chat working: {data['response'][:100]}...")

# ─── ADMIN TESTS ───
class TestAdmin:
    """Admin endpoints"""
    
    def test_admin_analytics(self, api_client, admin_token):
        """Test GET /admin/analytics"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/analytics",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "total_users" in data
        assert "total_students" in data
        assert "total_bookings" in data
        assert "revenue_data" in data
        print(f"✓ Admin analytics: {data['total_users']} users, {data['total_bookings']} bookings")
    
    def test_admin_get_users(self, api_client, admin_token):
        """Test GET /admin/users"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/users",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        print(f"✓ Admin users list: {len(data)} users")

# ─── PROGRESS TESTS ───
class TestProgress:
    """Progress tracking"""
    
    def test_get_progress(self, api_client, student_token):
        """Test GET /progress"""
        response = api_client.get(
            f"{BASE_URL}/api/progress",
            headers={"Authorization": f"Bearer {student_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "total_sessions" in data
        assert "completed_sessions" in data
        assert "streak_days" in data
        assert "categories" in data
        print(f"✓ Progress tracking: {data['completed_sessions']} sessions completed")
