# Sweety — Blood Glucose Tracker

Sweety is a full-stack web application that helps users
record and manage their daily blood glucose readings
and review daily and monthly reports.

## Features

- User registration and login
- Secure password hashing using bcrypt
- JWT-based authentication
- User-specific glucose readings
- Add, view, edit and delete readings
- Maximum four readings per day
- Duplicate slot prevention
- Glucose value and date validation
- Daily, month-to-date and previous-month reports
- Highest, lowest, average and total readings
- Responsive React dashboard
- Friendly empty states and validation messages
- Demo account with sample readings

### Bonus Feature

- Pagination for the GET /readings API

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT and bcrypt |
| Testing | Node.js Test Runner |
| Version Control | Git and GitHub |

## Project Structure

```text
sweety/
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── AuthForm.jsx
│   │   ├── Dashboard.jsx
│   │   ├── api.js
│   │   ├── constants.js
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   └── package.json
├── server/
│   ├── db/
│   │   └── schema.sql
│   ├── scripts/
│   │   ├── setup.js
│   │   └── seed.js
│   ├── src/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── app.js
│   │   ├── config.js
│   │   ├── db.js
│   │   ├── index.js
│   │   ├── reports.js
│   │   └── validation.js
│   ├── test/
│   ├── .env.example
│   └── package.json
├── docs/
│   └── screenshots/
├── .gitignore
├── package.json
└── README.md
```

## Prerequisites

- Node.js 22 or newer
- npm
- PostgreSQL
- Git

## Installation

Clone the repository:

```bash
git clone YOUR_PUBLIC_GITHUB_REPOSITORY_URL
cd sweety-blood-glucose-tracker
```

Install frontend and backend dependencies:

```bash
npm run setup
```

On Windows PowerShell, npm.cmd can be used instead of npm
if PowerShell blocks npm.ps1.

## Database Setup

Create two PostgreSQL databases:

```sql
CREATE DATABASE sweety;
```

```sql
CREATE DATABASE sweety_test;
```

Execute these separately through pgAdmin or psql.

The sweety database stores application data.

The sweety_test database is used for integration tests.

## Environment Configuration

Create the backend and frontend environment files
from their respective .env.example files.

On Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

### Backend Environment Variables

```env
PORT=4000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/sweety
TEST_DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/sweety_test
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
CLIENT_ORIGIN=http://localhost:5173
APP_TIME_ZONE=Asia/Kolkata
```

Adjust the database username, password and port according
to your PostgreSQL installation.

### Frontend Environment Variables

```env
VITE_API_URL=http://localhost:4000/api
```

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit real .env files or production credentials.

## Create Database Tables

From the root directory:

```bash
npm run db:setup
```

## Seed Demo Data

```bash
npm run seed
```

Demo login credentials:

- Email: demo@sweety.test
- Password: Demo1234!

The seed script creates sample readings for today,
the current month and the previous month.

These credentials are intended for local demonstration only.

## Running the Application

Open two separate terminals.

### Terminal 1 — Backend

```bash
npm run server
```

Backend URL:

http://localhost:4000

### Terminal 2 — Frontend

```bash
npm run client
```

Frontend URL:

http://localhost:5173

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a user |
| POST | /api/auth/login | Authenticate a user |

### Glucose Readings

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/readings | View own readings |
| POST | /api/readings | Add reading |
| PUT | /api/readings/:id | Update reading |
| DELETE | /api/readings/:id | Delete reading |

### Reports

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/reports/daily | Daily report |
| GET | /api/reports/month-to-date | Month-to-date report |
| GET | /api/reports/monthly | Previous calendar month report |

All readings and report endpoints require:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### Example Reading Request

```json
{
  "date": "2026-10-15",
  "slot": "morning",
  "value": 110
}
```

### Report Example

```text
GET /api/reports/daily?date=2026-10-15
```

### Pagination Example

```text
GET /api/readings?page=1&limit=20
```

## Validation Rules

- Glucose value is required.
- Value must be an integer between 40 and 600 mg/dl.
- Only one reading per time slot per day.
- Maximum four readings per day.
- Future dates are not allowed.
- Users can access only their own readings.

## Database Design

The database contains two main tables:

### Users

- id
- name
- email
- password_hash
- created_at

### Readings

- id
- user_id
- reading_date
- slot
- value
- created_at
- updated_at

A foreign key connects readings to users.

The unique constraint on user_id, reading_date and slot
prevents duplicate readings.

Because only four valid slots are allowed, this also
guarantees a maximum of four readings per day.

## Automated Testing

Run unit tests:

```bash
npm test
```

Run PostgreSQL integration tests:

```bash
npm run test:integration
```

Create a production frontend build:

```bash
npm run build
```

Tests cover:

- Glucose value boundaries
- Missing and invalid values
- Future dates
- Invalid time slots
- Password hashing
- Registration and login
- Duplicate readings
- User account isolation
- Editing and deletion
- Pagination
- Date range calculations
- Leap year handling
- Report statistics and empty states

Integration tests use an isolated temporary schema
inside the dedicated test database.

## Screenshots

### Login Screen

![Login Screen](docs/screenshots/01-login.png)

### Dashboard and Reports

![Dashboard](docs/screenshots/02-dashboard.png)

### Empty State

![Empty State](docs/screenshots/03-empty-state.png)

### Validation Error

![Validation](docs/screenshots/04-validation.png)

## Notes

### Assumptions

- PostgreSQL is used instead of MongoDB because the
  assignment explicitly requires PostgreSQL.
- All glucose measurements are recorded in mg/dl.
- The previous monthly report covers the entire
  calendar month before the selected date.
- Asia/Kolkata is the default application timezone.
- A fifth valid-slot reading must duplicate an
  existing slot, so the database's allowed-slot
  and unique constraints enforce the daily limit.
- Empty reports return zero readings and null
  statistics, with a friendly frontend message.
- JWT sessions expire after 12 hours.
- The current implementation stores the token in
  localStorage for simplicity.

## Docker Setup

The application supports Docker-based deployment using
three containers:

- React frontend served through Nginx
- Node.js and Express backend
- PostgreSQL database with persistent storage

### Run with Docker

Copy the root .env.example file to .env and configure
the database password and JWT secret.

```bash
docker compose up -d --build
```

Open http://localhost:8080.

### Seed Demo Data

```bash
docker compose exec sweety-api npm run seed
```

### Stop the Application

```bash
docker compose down
```

Database records are retained in a named Docker volume.

### Docker Features

- Multi-stage frontend build
- Independent backend container
- Nginx reverse proxy
- Automatic service discovery
- Database health checks
- Persistent PostgreSQL volume
- Private environment configuration
- Database backup and restore support

## Docker Hub Images

The frontend and backend Docker images are available
on Docker Hub.

| Image | Docker Hub Repository |
|---|---|
| Backend | rishabhdocker2003/sweety-api:1.0 |
| Frontend | rishabhdocker2003/sweety-client:1.0 |

### Pull the images

```bash
docker pull rishabhdocker2003/sweety-api:1.0
docker pull rishabhdocker2003/sweety-client:1.0
```

The application uses separate frontend, backend and
PostgreSQL containers managed through Docker Compose.

### Future Improvements

- Glucose trend charts
- Frontend component tests
- Secure HttpOnly cookie-based authentication
- API rate limiting
- Password reset functionality
- Doctor and patient roles
- Detailed accessibility testing
- Production database migrations and monitoring

## Disclaimer

Sweety is a glucose recording and reporting tool.
It is not intended to provide medical diagnoses
or treatment recommendations.

## Developer

Rishabh Raj

Built as part of the Kenpath Junior Full Stack Developer
assignment.