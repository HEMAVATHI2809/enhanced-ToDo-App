# Quick Start Guide

## Quick Setup (3 Steps)

### Step 1: Setup Backend
```bash
cd todo-app/backend
npm install
```

Create `.env` file:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/todoapp
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
```

### Step 2: Setup Frontend
```bash
cd ../temp-app
npm install
```

### Step 3: Run Everything
```bash
cd ../backend
npm run dev
```

This starts both backend (port 5000) and frontend (port 3000) automatically!

---

## Which Folder is the Frontend?

- ✅ **`temp-app`** - This is the actual frontend React app (USE THIS)
- ❌ **`frontend-old`** - Empty folder, ignore this

---

## Manual Run (If you prefer separate terminals)

**Terminal 1 - Backend:**
```bash
cd todo-app/backend
npm start
```

**Terminal 2 - Frontend:**
```bash
cd todo-app/temp-app
npm start
```

---

## Access the App

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

Make sure MongoDB is running before starting the backend!


