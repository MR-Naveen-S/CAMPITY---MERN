# Campity — Campus Task & Verified Helper Platform

## 1. Project Description
**Campity** is a full-stack MERN web application designed to solve everyday campus favor coordination problems. Students on campus frequently need quick help—such as picking up printouts from the college Xerox shop before a lab deadline, canteen/library pickups, or formatting seminar slides—but posting in open chat groups often attracts unreliable or unverified helpers.

Campity introduces a **verified campus workflow**: students register with their college email, roll number, and department; posters review each applicant's historical star rating and completed task count before approving one helper; contact details are revealed **only** after approval; and completed tasks award points and ratings that power a **Monthly Best Helper Leaderboard**.

---

## 2. Features & Functionality
- **Student Authentication (JWT + bcrypt):** Register and log in with college email, name, roll number, department, and phone number. Passwords are hashed with `bcryptjs` and routes are protected via JWT Bearer tokens.
- **Post a Campus Task:** Create tasks with title, description, category (`Printout & Delivery`, `Errands & Pickup`, `Academic & Notes Help`, `Tech Support`, `Other`), optional pickup location, required drop-off location, deadline, reward description, and monthly points.
- **Campus Task Feed:** Browse `OPEN` tasks with live search (title, description, pickup/drop-off locations) and category filtering.
- **Request to Equip:** Interested helpers submit a request to equip a task with an optional note; their verified rating and completed task count are attached for the poster to inspect.
- **Verify & Approve Helper:** Posters inspect all applicants in a modal, filter out unreliable helpers, and click **Approve**. Task status transitions to `IN_PROGRESS` and contact details (`email`, `phone`) are revealed to both parties.
- **Complete, Reward & Rate:** Posters mark `IN_PROGRESS` tasks as `COMPLETED` and submit a 1–5 star rating, automatically recalculating the helper's `ratingAverage`, `ratingCount`, `tasksCompleted`, and `monthlyPoints`.
- **Monthly Best Helper Leaderboard:** Ranks top campus helpers by `monthlyPoints` and `ratingAverage`.
- **Public Helper Profiles:** View any student's verified stats and recent completed tasks.
- **Business Rule & Edge-Case Enforcement:** Prevents self-applications, duplicate applications, non-poster approvals/cancellations/completions, invalid status transitions, and invalid ObjectIds with appropriate HTTP status codes (`400`, `401`, `403`, `404`, `500`).

---

## 3. Technologies Used
- **Database:** MongoDB Atlas with Mongoose ODM
- **Backend:** Node.js, Express.js, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`
- **Frontend:** React.js (Vite), React Router DOM, Axios, responsive custom CSS

---

## 4. Application Architecture
```text
/
├── server/
│   ├── config/
│   │   └── db.js                 # MongoDB Atlas connection
│   ├── models/
│   │   ├── User.js               # Student schema + bcrypt hooks
│   │   └── Task.js               # Task schema + categories/statuses/indexes
│   ├── controllers/
│   │   ├── authController.js     # Register, login, getMe
│   │   ├── taskController.js     # Feed, create, my-tasks, apply, approve, complete, cancel
│   │   └── userController.js     # Leaderboard & public helper profile
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── taskRoutes.js
│   │   └── userRoutes.js
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT protect middleware
│   │   └── errorMiddleware.js    # Centralized error & ObjectId/validation handler
│   ├── seed.js                   # Sample students & campus tasks
│   ├── server.js                 # Express app & server entry point
│   └── .env.example
└── client/
    ├── src/
    │   ├── components/           # Navbar, TaskCard, ApplicantModal, RatingModal, ProtectedRoute
    │   ├── pages/                # Login, Register, Feed, CreateTask, Dashboard, Leaderboard, Profile
    │   ├── services/
    │   │   └── api.js            # Axios instance with JWT interceptor
    │   ├── context/
    │   │   └── AuthContext.jsx   # Auth state & token persistence
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    └── .env.example
```

---

## 5. Setup & Installation Instructions

### Prerequisites
- Node.js (v18+ recommended) and npm
- A MongoDB Atlas cluster (with your current IP address added under **Network Access → IP Access List**)

### Step 1: Clone & Install Dependencies
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### Step 2: Configure Environment Variables
Create `server/.env` from `server/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/campity?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
```

Create `client/.env` from `client/.env.example` (optional, defaults to `http://localhost:5000/api`):
```env
VITE_API_URL=http://localhost:5000/api
```

### Step 3: Seed Sample Campus Data
```bash
cd server
npm run seed
```
This creates 3 sample student accounts (password for all: `password123`) and 5 realistic campus tasks:
- `aarav.sharma@campity.edu` (22CSE104)
- `priya.nair@campity.edu` (22ECE042)
- `rohan.verma@campity.edu` (23ME019)

---

## 6. Running Backend & Frontend

**Terminal 1 — Start Backend (`server/`):**
```bash
cd server
npm run dev
```
Server runs on `http://localhost:5000` (health check: `GET /api/health`).

**Terminal 2 — Start Frontend (`client/`):**
```bash
cd client
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## 7. Screenshots & Demo Link
- **Live Demo:** `[Add deployed URL or demo video link here]`
- **Screenshots:**
  - `[Placeholder: Campus Task Feed]`
  - `[Placeholder: Verify & Approve Helper Modal]`
  - `[Placeholder: Dashboard with Contact Reveal & Rating Modal]`
  - `[Placeholder: Monthly Best Helper Leaderboard]`

---

## 8. AI Development Experience (Code0)
`[Placeholder: Describe your overall experience using Code0 to plan, scaffold, debug, and test Campity—such as how phase-by-phase execution helped keep the architecture modular and how you reviewed generated code.]`

---

## 9. Specific Code0 Development Tasks
1. **Task 1 — Database Schema & Seed Design**
   - *How Code0 helped:* `[Placeholder]`
   - *What I independently verified:* `[Placeholder]`
   - *Final outcome:* `[Placeholder]`
2. **Task 2 — Task Lifecycle & Authorization Business Rules**
   - *How Code0 helped:* `[Placeholder]`
   - *What I independently verified:* `[Placeholder]`
   - *Final outcome:* `[Placeholder]`
3. **Task 3 — React Frontend, Modals & JWT Auth Flow**
   - *How Code0 helped:* `[Placeholder]`
   - *What I independently verified:* `[Placeholder]`
   - *Final outcome:* `[Placeholder]`
4. **Task 4 — End-to-End API & Edge-Case Verification**
   - *How Code0 helped:* `[Placeholder]`
   - *What I independently verified:* `[Placeholder]`
   - *Final outcome:* `[Placeholder]`
