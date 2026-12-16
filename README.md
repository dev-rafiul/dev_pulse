# DevPulse – Internal Tech Issue & Feature Tracker

DevPulse is a RESTful API-based issue tracking system designed for software development teams. It allows contributors to report bugs, suggest new features, and manage issues while maintainers have additional permissions to manage the issue workflow.

## 🌐 Live URL

- **Live API:** [(https://devpulse-ivory-seven.vercel.app/)]


## ✨ Features

- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Role-based authorization (Contributor and Maintainer).
- Create bug reports and feature requests.
- Retrieve all issues and individual issue details.
- Filter issues by type and status.
- Sort issues by newest or oldest.
- Update issues based on user permissions.
- Delete issues (Maintainer only).
- Standardized API responses and error handling.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| TypeScript | Type safety |
| Express.js | Backend framework |
| PostgreSQL | Relational database |
| pg | PostgreSQL native driver |
| bcrypt | Password hashing |
| jsonwebtoken | JWT authentication |
| dotenv | Environment configuration |
| http-status-codes | HTTP status management |

## 📁 Project Structure

```text
devpulse/
├── src/
│   ├── config/
│   ├── modules/
│   │   ├── auth/
│   │   └── issues/
│   ├── middleware/
│   ├── utils/
│   ├── types/
│   ├── app.ts
│   └── server.ts
├── .env
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## ⚙️ Installation & Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the project directory

```bash
cd devpulse
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory.

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
```

### 5. Create the PostgreSQL database

Create a database named `devpulse_db` and execute the SQL schema provided in the Database Schema section.

### 6. Run the development server

```bash
npm run dev
```

### 7. Build the project

```bash
npm run build
```

### 8. Run the production server

```bash
npm start
```

## 🔐 Authentication

DevPulse uses JWT-based authentication.

For protected endpoints, include the JWT token in the request header:

```http
Authorization: YOUR_JWT_TOKEN
```

### User Roles

| Role | Permissions |
|---|---|
| contributor | Create issues, view issues, update own open issues |
| maintainer | All contributor permissions, update any issue, delete any issue |

## 🌍 API Endpoints

Base URL:

```text
/api
```

### Authentication Routes

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | /auth/signup | Register a new user | Public |
| POST | /auth/login | Login and receive JWT | Public |

### Issue Routes

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | /issues | Create a new issue | Authenticated |
| GET | /issues | Retrieve all issues | Public |
| GET | /issues/:id | Retrieve a single issue | Public |
| PATCH | /issues/:id | Update an issue | Owner / Maintainer |
| DELETE | /issues/:id | Delete an issue | Maintainer |

### Query Parameters

The GET `/api/issues` endpoint supports:

| Parameter | Accepted Values | Default |
|---|---|---|
| sort | newest, oldest | newest |
| type | bug, feature_request | None |
| status | open, in_progress, resolved | None |

Example:

```http
GET /api/issues?sort=newest&type=bug&status=open
```

## 🗄️ Database Schema

DevPulse uses PostgreSQL with two primary tables.

### 1. Users Table

| Column | Data Type | Description |
|---|---|---|
| id | SERIAL | Primary key |
| name | VARCHAR(255) | User's full name |
| email | VARCHAR(255) | Unique email |
| password | TEXT | Hashed password |
| role | VARCHAR(20) | contributor / maintainer |
| created_at | TIMESTAMP | Account creation time |
| updated_at | TIMESTAMP | Last update time |

### 2. Issues Table

| Column | Data Type | Description |
|---|---|---|
| id | SERIAL | Primary key |
| title | VARCHAR(150) | Issue title |
| description | TEXT | Issue description |
| type | VARCHAR(30) | bug / feature_request |
| status | VARCHAR(30) | open / in_progress / resolved |
| reporter_id | INTEGER | ID of the reporting user |
| created_at | TIMESTAMP | Issue creation time |
| updated_at | TIMESTAMP | Last update time |

## 📦 Standard API Response

### Success Response

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

### Error Response

```json
{
  "success": false,
  "message": "Something went wrong",
  "errors": "Error details"
}
```

## 📊 HTTP Status Codes

| Status Code | Description |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 500 | Internal Server Error |

## 👨‍💻 Author

**Rafiul Islam**



---

*DevPulse – Helping software teams track issues and improve collaboration.*