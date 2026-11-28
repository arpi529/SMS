# Student Management System

A Node.js, Express, and MongoDB student management app with a browser interface, JWT authentication, and `admin` / `student` roles.

## Requirements

- Node.js 18+
- MongoDB

## Setup

```bash
npm install
```

Copy `.env.example` to `.env`, set `MONGODB_URI` and a long random `JWT_SECRET`, then run:

```bash
npm run seed
npm run dev
```

The seed command creates the admin account from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` if it does not exist, and inserts the sample students idempotently. Change the example seed credentials before using them. The API listens on `http://localhost:3000` by default.

Open `http://localhost:3000` for the website. Use the circular **Admin Login** button for the admin-specific sign-in flow; it rejects accounts that are not admins. Regular sign-in supports both roles. The website supports filtering, sorting, pagination, and admin create/edit/delete actions.

## Response format

All responses use this shape:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

Errors use `success: false`, a descriptive `message`, and `data: null`. Common status codes are 400 (invalid input), 401 (missing/invalid token or credentials), 403 (not an admin), 404 (missing resource), and 409 (duplicate email).

## API

### Register

`POST /api/auth/register`

```json
{
  "email": "student@example.com",
  "password": "StrongPass123",
  "role": "student"
}
```

`role` is optional and defaults to `student`. As requested, `admin` is also accepted. Use protected admin account provisioning for deployments where public admin registration should not be enabled.

### Login

`POST /api/auth/login`

```json
{
  "email": "admin@example.com",
  "password": "ChangeMe123!"
}
```

Returns a JWT in `data.token`. Send it on protected requests as `Authorization: Bearer <token>`.

### Students

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/students` | Admin | Create a student |
| GET | `/api/students` | Authenticated | List/filter students |
| GET | `/api/students/:id` | Authenticated | Get one student |
| PUT | `/api/students/:id` | Admin | Update student fields |
| DELETE | `/api/students/:id` | Admin | Delete a student |

Student fields: `name`, `email`, `age` (positive integer), `marks` (0-100), `city`, and `department`. Student emails must be unique.

List query parameters:

- `city`, `department`: exact, case-insensitive matches
- `minMarks`: marks strictly greater than this value
- `minAge`, `maxAge`: inclusive age bounds
- `sort`: `marks` or `createdAt` (default `createdAt`)
- `order`: `asc` or `desc` (default `desc`)
- `page`: 1-based page number (default `1`)
- `limit`: page size from 1 to 100 (default `10`)

### cURL samples

Register a student:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"new.student@example.com","password":"StrongPass123"}'
```

Login as the seeded admin:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"ChangeMe123!"}'
```

Set the returned token before the following requests:

```bash
TOKEN="<jwt>"
```

Create a student:

```bash
curl -X POST http://localhost:3000/api/students \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Sam Lee","email":"sam.lee@example.com","age":20,"marks":87.5,"city":"Pune","department":"Computer Science"}'
```

List and filter students:

```bash
curl "http://localhost:3000/api/students?city=pune&department=Computer%20Science&minMarks=75&minAge=18&maxAge=22&sort=marks&order=desc&page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

Get, update, and delete a student:

```bash
curl http://localhost:3000/api/students/<student-id> \
  -H "Authorization: Bearer $TOKEN"

curl -X PUT http://localhost:3000/api/students/<student-id> \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"marks":91}'

curl -X DELETE http://localhost:3000/api/students/<student-id> \
  -H "Authorization: Bearer $TOKEN"
```
