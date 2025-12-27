# Todo App

A full-stack todo application built with React and Node.js/Express, featuring user authentication and task management with priority levels.

## Features

- 🔐 User authentication (Register/Login)
- ✅ Task management (Create, Read, Update, Delete)
- 📅 Due date tracking
- 🎯 Priority levels (High, Medium, Low)
- 📱 Responsive design
- 🔔 Toast notifications

## Tech Stack

### Frontend
- React 19
- React Router DOM
- Axios
- React Toastify
- React DatePicker
- React Icons
- Date-fns

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT Authentication
- Bcryptjs for password hashing

## Project Structure

```
todo-app/
├── backend/
│   ├── controllers/
│   │   ├── authController.js
│   │   └── taskController.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── User.js
│   │   └── Task.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── taskRoutes.js
│   ├── server.js
│   └── package.json
└── temp-app/ (Frontend)
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   ├── services/
    │   └── utils/
    └── package.json
```

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

### Important Note
The frontend is located in the **`temp-app`** folder (not `frontend-old` which is empty). Use `temp-app` for all frontend operations.

### Option 1: Run Both Together (Recommended)

1. Navigate to the backend directory:
```bash
cd todo-app/backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the backend directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/todoapp
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
```

4. Install frontend dependencies:
```bash
cd ../temp-app
npm install
cd ../backend
```

5. Run both backend and frontend together:
```bash
npm run dev
```

This will start:
- Backend on `http://localhost:5000`
- Frontend on `http://localhost:3000`

### Option 2: Run Separately

#### Backend Setup

1. Navigate to the backend directory:
```bash
cd todo-app/backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the backend directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/todoapp
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
```

4. Start the backend server:
```bash
npm start
# or for development with auto-reload:
npm run server
```

The backend will run on `http://localhost:5000`

#### Frontend Setup

1. Open a **new terminal** and navigate to the frontend directory:
```bash
cd todo-app/temp-app
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the temp-app directory (optional, defaults to localhost:5000):
```env
REACT_APP_API_URL=http://localhost:5000/api
```

4. Start the development server:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile (Protected)

### Tasks
- `GET /api/tasks` - Get all tasks for authenticated user (Protected)
- `POST /api/tasks` - Create a new task (Protected)
- `PUT /api/tasks/:id` - Update a task (Protected)
- `DELETE /api/tasks/:id` - Delete a task (Protected)

## Usage

1. Start MongoDB (if using local installation)
2. Start the backend server
3. Start the frontend development server
4. Open `http://localhost:3000` in your browser
5. Register a new account or login
6. Start creating and managing your tasks!

## Notes

- Tasks are automatically prioritized based on due dates:
  - High: Due today or overdue
  - Medium: Due within 3 days
  - Low: Due after 3 days
- All task routes require authentication via JWT token
- Tokens are stored in localStorage

## License

ISC

