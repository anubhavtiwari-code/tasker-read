# TaskFlow — Project Management App

A full-stack project management web application with role-based access control (Admin/Member), built with Node.js, Express, PostgreSQL, and a premium dark-themed UI.

![TaskFlow](https://img.shields.io/badge/TaskFlow-Project%20Management-6366f1?style=for-the-badge)

## 🚀 Features

- **Authentication** — Secure signup/login with JWT tokens and bcrypt password hashing
- **Projects & Teams** — Create projects, invite team members by email, assign roles (Admin/Member)
- **Task Management** — Create, assign, and track tasks with Kanban board + list view
- **Dashboard** — Real-time stats, task status breakdown, recent tasks, overdue alerts
- **Role-Based Access Control** — Admins can manage projects, members, and all tasks; Members can view/update assigned tasks
- **Responsive Design** — Works on desktop, tablet, and mobile

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express.js |
| Database | PostgreSQL |
| Auth | JWT + bcrypt |
| Frontend | Vanilla HTML/CSS/JS (SPA) |
| Deployment | Railway |

## 📦 Project Structure

```
taskflow/
├── server.js                  # Express server entry point
├── package.json
├── railway.json               # Railway deployment config
├── config/
│   └── database.js            # PostgreSQL pool + schema init
├── middleware/
│   └── auth.js                # JWT auth + role-based access middleware
├── routes/
│   ├── auth.js                # Register, Login, Get current user
│   ├── projects.js            # Project CRUD + member management
│   ├── tasks.js               # Task CRUD with filtering
│   ├── dashboard.js           # Dashboard stats & analytics
│   └── users.js               # User listing
└── public/
    ├── index.html             # SPA shell
    ├── css/styles.css          # Complete design system
    └── js/
        ├── api.js             # API client module
        ├── router.js          # Hash-based SPA router
        ├── components.js      # Shared UI components
        ├── app.js             # App entry point
        └── pages/
            ├── auth.js        # Login & Register pages
            ├── dashboard.js   # Dashboard page
            ├── projects.js    # Projects listing page
            └── project-detail.js  # Project detail + Kanban board
```

## 🗄️ Database Schema

- **users** — id, name, email, password (hashed), role (admin/member), avatar_color
- **projects** — id, name, description, status (active/completed/archived), created_by
- **team_members** — project_id, user_id, role (admin/member) — junction table
- **tasks** — id, title, description, status (todo/in-progress/review/done), priority (low/medium/high/critical), project_id, assigned_to, due_date

## 🔐 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Get current user |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | List all projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Get project details |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| POST | `/api/projects/:id/members` | Add team member |
| DELETE | `/api/projects/:id/members/:userId` | Remove member |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/project/:projectId` | Get project tasks |
| POST | `/api/tasks/project/:projectId` | Create task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Get dashboard statistics |
| GET | `/api/dashboard/recent-tasks` | Get recent tasks |
| GET | `/api/dashboard/overdue` | Get overdue tasks |

## 🏃 Local Development

### Prerequisites
- Node.js >= 18
- PostgreSQL installed and running

### Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd taskflow
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your PostgreSQL credentials:
   ```
   DATABASE_URL=postgresql://postgres:password@localhost:5432/taskflow
   JWT_SECRET=your-super-secret-jwt-key-change-this
   PORT=3000
   NODE_ENV=development
   ```

4. **Create the database**
   ```bash
   createdb taskflow
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open** http://localhost:3000

## 🚀 Deploy on Railway

1. Push your code to a GitHub repository
2. Go to [Railway](https://railway.app) and create a new project
3. Add a **PostgreSQL** plugin from the Railway dashboard
4. Connect your GitHub repository
5. Set environment variables:
   - `JWT_SECRET` — a long random string
   - `NODE_ENV` — `production`
   - `DATABASE_URL` — auto-configured by Railway's PostgreSQL plugin
6. Deploy! Railway will auto-detect the `railway.json` config

## 👥 Role-Based Access

| Permission | Admin | Member |
|-----------|-------|--------|
| Create projects | ✅ | ✅ |
| Delete/edit any project | ✅ | ❌ (own only) |
| Add/remove team members | ✅ | ❌ |
| Create tasks | ✅ | ✅ |
| Edit any task | ✅ | ❌ (assigned only) |
| Delete any task | ✅ | ❌ (created only) |
| View dashboard | ✅ (all data) | ✅ (own data) |

## 📄 License

MIT
