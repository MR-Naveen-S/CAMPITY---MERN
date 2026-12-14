# Campity — Campus Task & Verified Helper Platform

## 1. Project Description
**Campity** is a full-stack MERN web application designed to solve everyday campus favor coordination problems. Students on campus frequently need quick help—such as picking up printouts from the college Xerox shop before a lab deadline, canteen/library pickups, or formatting seminar slides—but posting in open chat groups often attracts unreliable or unverified helpers.

Campity introduces a campus-focused workflow: registration is restricted to the `kpriet.ac.in` email domain and collects a roll number and department. Posters review each applicant's rating and completed task count before approving a helper. Contact details are revealed only after approval. Completed tasks award points and ratings, with a **Monthly Best Helper Leaderboard** based on this month's completed tasks. Mailbox ownership verification is not implemented.

---

## 2. Features & Functionality
- **Student Authentication (JWT + bcrypt):** Registration accepts only the exact `@kpriet.ac.in` email domain and collects name, roll number, department, and phone number. Passwords are hashed with `bcryptjs` and private routes require a JWT Bearer token. Domain restriction does not prove mailbox ownership; email confirmation is a known limitation.
- **Post a Campus Task:** Create tasks with title, description, category (`Printout & Delivery`, `Errands & Pickup`, `Academic & Notes Help`, `Tech Support`, `Other`), optional pickup location, required drop-off location, deadline, reward description, and monthly points.
- **Campus Task Feed:** Browse `OPEN` tasks with live search (title, description, pickup/drop-off locations) and category filtering.
- **Apply to Help:** Interested helpers apply with an optional note; the poster can review their campus profile, rating, and completed task count.
- **Verify & Approve Helper:** Posters inspect all applicants in a modal, filter out unreliable helpers, and click **Approve**. Task status transitions to `IN_PROGRESS` and contact details (`email`, `phone`) are revealed to both parties.
- **Complete, Reward & Rate:** Posters mark `IN_PROGRESS` tasks as `COMPLETED` and submit a 1–5 star rating. Helper lifetime rating and completion statistics are updated.
- **Monthly Best Helper Leaderboard:** Ranks helpers using points from tasks completed in the current calendar month. The ranking is calculated from task completion records, so points roll over automatically at the start of each month.
- **Public Helper Profiles:** View a student's reputation stats and recent completed tasks.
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
COLLEGE_EMAIL_DOMAIN=kpriet.ac.in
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
> Use this only with a fresh development database. The seed script clears existing `users` and `tasks` collections before inserting demo data.
This creates 3 sample student accounts (password for all: `password123`) and 5 realistic campus tasks:
- `aarav.sharma@kpriet.ac.in` (22CSE104)
- `priya.nair@kpriet.ac.in` (22ECE042)
- `rohan.verma@kpriet.ac.in` (23ME019)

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
- **Live Demo:** Not deployed yet. Run the application locally using the steps above.
- **Submission checklist:** [Download the Excel assessment tracker](outputs/01a27559-1d69-7e83-93bf-ff0c470a7e35/Campity_Submission_Checklist.xlsx). It records each assessment requirement, status, evidence, verification results, Code0 activities, and remaining follow-up.
- **Screenshots:** [Task feed](screenshots/01-task-feed.png) · [Applicant review](screenshots/02-applicant-review.png) · [Approved contact](screenshots/03-approved-contact.png) · [Monthly leaderboard](screenshots/04-leaderboard.png) · [Create task](screenshots/05-create-task.png) · [Helper profile](screenshots/06-helper-profile.png) · [Dashboard](screenshots/07-equipped-tasks.png) · [Login](screenshots/08-login-page.png) · [Registration](screenshots/09-register-page.png) · [Filtered feed](screenshots/10-feed-filtered.png) · [Apply to help](screenshots/11-request-to-equip.png) · [Rating modal](screenshots/12-rating-modal.png).
- **Demo:** No hosted demo is available. The screenshots show the main workflows; run the application locally using the instructions above for a live demonstration. The leaderboard image currently shows November 2026 and should be refreshed before final submission.

## 8. Tests and Known Limitations
Run backend schema and college email domain checks with `cd server && npm test`. Build the React client with `cd client && npm run build`. An optional database-backed workflow test is available at `server/test/workflow.integration.test.js`; set `CAMPITY_TEST_MONGO_URI` to a disposable database named `campity_test_*` or `campity_assessment_*`, then run `node --test test/workflow.integration.test.js` from `server/`. The test drops that database after it runs. Do not point it at a database containing data you need.

The KPRIET domain restriction checks the address suffix; it does not prove mailbox ownership. Email ownership verification is not implemented. The database-backed workflow test was added but could not complete in this environment because Atlas DNS timed out during the test connection; rerun it against a reachable disposable replica-set database. Task completion uses MongoDB transactions, which require a replica set or sharded cluster. The monthly leaderboard uses completed task records dated within the current calendar month, while reputation statistics remain lifetime totals. Seed reputation totals are illustrative and do not reconcile to the sample tasks.

---

## 9. AI Development Experience (Code0)
I used the Code0 VS Code extension for five read-only code reviews. I checked its findings against the working tree, made the code changes myself, and independently ran the backend unit tests and frontend production build. Code0 did not edit files or run those checks.

I also opened every Code0 area shown in the extension: Git Tree, Chat, Functions, Tasks, and Graph. Git Tree displayed the local branch, initial commit, and uncommitted changes. Chat completed a registration-flow trace. Functions was unavailable because CodeZero reported that this repository had not finished cataloguing. Tasks showed an existing registration work item started in another tab; its sample still uses the old `@campity.edu` domain and needs updating to `@kpriet.ac.in` before it can be used as a valid Campity registration check. Graph displayed zero nodes and edges and reported that this repository is not shared with the account's team graph. I did not share the source code to that team graph.

---

## 10. Specific Code0 Development Tasks
1. **Database schema and seed review**
   - *How Code0 helped:* Reviewed the User and Task model requirements, indexes, uniqueness, and seed coverage against the README. It identified that mailbox ownership was not verified, roll numbers were not unique, and seeded lifetime reputation did not reconcile to the included completed tasks.
   - *What I independently verified:* Checked the schemas, email-domain helper, auth controller, and seed records; added backend tests for exact KPRIET domain matching and Mongoose schema validation.
   - *Outcome:* Registration now rejects addresses outside `kpriet.ac.in`; the README describes domain restriction accurately and calls seeded reputation illustrative. Mailbox ownership verification remains a known limitation.
2. **Task lifecycle and authorization review**
   - *How Code0 helped:* Traced apply, approve, complete, cancel, and `/my-tasks`, and found that non-selected applicants received the approved helper’s email and phone in the API response even though the UI hid them.
   - *What I independently verified:* Reproduced the data path in the controller and added sanitizer tests for non-selected applicants and approved-helper access.
   - *Outcome:* `/my-tasks` now removes both parties’ contact fields from non-selected applicants; only the approved helper retains access to the poster’s contact details.
3. **React workflow review**
   - *How Code0 helped:* Traced auth persistence, feed/apply, applicant approval, contact reveal, completion, and leaderboard behavior. It flagged stale React auth state after a 401, a misleading “monthly points” label, stale leaderboard errors, and “Verify” wording that implied mailbox verification.
   - *What I independently verified:* Checked the Axios interceptor, AuthContext, leaderboard fetch, rating modal, and applicant modal; rebuilt the React client after the updates.
   - *Outcome:* A 401 now clears React auth state, leaderboard retries clear prior errors, points wording distinguishes lifetime from monthly totals, and the modal says “Review & Approve Helper.”
4. **API edge-case review**
   - *How Code0 helped:* Produced a code-inspection matrix for missing fields, invalid IDs, unauthorized actors, invalid status transitions, duplicate/self-applications, invalid ratings, and duplicate completion. It highlighted check-then-save races in application and completion flows, then caught an out-of-scope task reference after the transaction refactor.
   - *What I independently verified:* Added tests for email domain checks, model validation, and contact sanitization; ran `npm test` (8 passing) and `npm run build` successfully. The test suite does not exercise the full API against MongoDB, and Code0 did not run these commands.
   - *Outcome:* Application insertion and approval/cancellation transitions use conditional atomic updates; completion captures its response and updates task state/helper statistics in one MongoDB transaction. The out-of-scope event reference was fixed. API-level concurrency behavior still needs runtime verification against a replica-set MongoDB development database.
5. **Registration-flow trace in Code0 Chat**
   - *How Code0 helped:* Traced the React form, auth context, public Express route, controller, email helper, User model, and MongoDB persistence path.
   - *What I independently verified:* Checked `Register.jsx`, `AuthContext.jsx`, `authController.js`, `email.js`, `User.js`, and the error middleware against the trace.
   - *Outcome:* The server normalizes the submitted address and checks the exact configured domain (default `kpriet.ac.in`), then checks for an existing email before creating the user. A unique email index and duplicate-key handling protect duplicate registration. The domain can be changed through `COLLEGE_EMAIL_DOMAIN`; mailbox ownership is not verified.
