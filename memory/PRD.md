# Glo Studio - Online Yoga Studio Platform PRD

## Overview
Glo Studio is a production-grade mobile yoga studio platform built with Expo React Native, FastAPI, and MongoDB. It features a dark premium aesthetic inspired by glo.com.

## Tech Stack
- **Frontend**: Expo React Native (SDK 54) + TypeScript
- **Backend**: FastAPI (Python) + MongoDB (Motor async driver)
- **AI Integration**: GPT-5.2 via Emergent LLM Key
- **Auth**: JWT (bcrypt + PyJWT)

## User Roles
1. **Student** - Browse classes, book sessions, track progress, subscribe to plans, use AI coach
2. **Instructor** - Create/manage classes, view student bookings, set schedules
3. **Admin** - Manage users, approve instructors, view analytics

## Core Features
### Authentication
- JWT-based auth with access (60min) + refresh (7 days) tokens
- bcrypt password hashing
- Brute force protection (5 attempts = 15min lockout)
- Role-based access control

### Class System
- 6 categories: Vinyasa, Hatha, Meditation, Power, Yin, Flexibility
- Search and filter by category/difficulty
- Class detail pages with instructor info

### Booking System
- Calendar-based date picker (7-day view)
- Real-time booking with double-booking prevention
- Booking confirmation and cancellation
- Capacity tracking

### Subscription System (MOCK)
- 3 plans: Basic ($9.99), Pro ($19.99), Premium ($39.99)
- Feature gating based on plan
- Admin-editable plan configuration

### AI Yoga Coach
- GPT-5.2 powered chat via Emergent LLM Key
- Personalized yoga guidance, pose tips, wellness advice
- Chat history stored per user in MongoDB
- Fallback responses if AI unavailable

### Dashboards
- **Student**: Progress tracking, upcoming bookings, subscription status
- **Instructor**: Class management, student bookings overview
- **Admin**: User management, analytics (mock revenue), instructor approvals

## Database Collections
- users, classes, schedules, bookings, subscriptions, subscription_plans, chat_history, login_attempts, password_reset_tokens

## Design
- Dark premium theme (#050505 background, #E2E8F0 primary)
- Midnight & Silver palette
- Glassmorphism tab bar
- High-quality Unsplash images
- Generous spacing, elegant typography

## API Endpoints
- `/api/auth/*` - Authentication
- `/api/classes/*` - Class CRUD
- `/api/schedules/*` - Schedule management
- `/api/bookings/*` - Booking CRUD
- `/api/subscriptions/*` - Subscription management
- `/api/chat/*` - AI Coach
- `/api/admin/*` - Admin operations
- `/api/instructor/*` - Instructor operations
- `/api/profile` - Profile management
- `/api/progress` - Progress tracking
