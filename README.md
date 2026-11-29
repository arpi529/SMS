# Student Management System

A basic student-management website and REST API built with Node.js, Express, MongoDB, and Mongoose. Admins can create, edit, and delete student records; students can sign in and browse records.

## Contents

- [Download the repository](#download-the-repository)
- [Requirements](#requirements)
- [Configure the project](#configure-the-project)
- [Run the project](#run-the-project)
- [Sign in and use the website](#sign-in-and-use-the-website)
- [Project structure](#project-structure)
- [API quick reference](#api-quick-reference)
- [Troubleshooting](#troubleshooting)

## Download the repository

Open PowerShell or a terminal, choose a folder where you want the project, then run:

```powershell
git clone https://github.com/arpi529/SMS.git
cd SMS
```

Alternatively, open the repository on GitHub, select **Code → Download ZIP**, extract the ZIP, and open the extracted `SMS` folder in VS Code.

## Requirements

- Node.js 18 or newer (npm is included with Node.js)
- MongoDB running locally, or a MongoDB Atlas database
- Git, if you are cloning the repository

Check that Node.js and npm are installed:

```powershell
node --version
npm --version
```

## Configure the project

Install the project dependencies and create your local environment file:

```powershell
npm ci
Copy-Item .env.example .env
```

Open `.env` and set the values for your machine:

```powershell
notepad .env
```

Configure these values:

| Variable | What to set |
| --- | --- |
| `PORT` | Website port; use `3000` unless it is already occupied |
| `MONGODB_URI` | Local default: `mongodb://127.0.0.1:27017/student_management`; replace it with your Atlas URI if using MongoDB Atlas |
| `JWT_SECRET` | A long, random secret; generate one with the command below |
| `JWT_EXPIRES_IN` | JWT lifetime, for example `1d` |
| `SEED_ADMIN_EMAIL` | Email address for the initial admin account |
| `SEED_ADMIN_PASSWORD` | Strong password for the initial admin account |

Generate a random JWT secret in PowerShell, then paste the output into `.env`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Keep `.env` private. It is excluded from Git; do not upload it or share its secrets.

## Run the project

Start MongoDB first. Then, from the project folder, create the initial admin and sample students and start the development server:

```powershell
npm run seed
npm run dev
```

Open **http://localhost:3000** (or `http://localhost:<PORT>` if you changed the port). Leave the terminal running while you use the website. Stop the server with **Ctrl+C**.

For a non-watch server process, use:

```powershell
npm start
```

The seed command safely adds the initial admin and three sample students if they do not already exist. It does not overwrite the password of an existing admin; changing `SEED_ADMIN_PASSWORD` alone will not rotate an account that is already in MongoDB.

## Sign in and use the website

1. Open the website URL above.
2. Select **Admin Login** to sign in as an administrator, or use regular sign-in for a student account.
3. Use the admin email and password configured in `.env`.
4. Admins can add, edit, and delete students. Signed-in users can browse, filter, sort, and paginate through student records.
5. To create a student account, choose **Create account**. Public admin signup is disabled in production; create the initial admin through the seed configuration.

## Project structure

```text
SMS/
├── config/          MongoDB connection
├── controllers/     Authentication and student request handlers
├── middleware/      Authentication, validation, and error handling
├── models/          Mongoose User and Student schemas
├── public/          Website HTML, CSS, and browser JavaScript
├── routes/          Authentication and student API routes
├── utils/           Shared helpers and registration policy
├── .env.example     Environment-variable template
├── app.js           Express app and static website
├── seed.js          Initial admin and sample-student seeding
└── server.js        Server startup
```

## API quick reference

All API responses use `{ "success": true|false, "message": "...", "data": ... }`.

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Public; new accounts default to student |
| `POST` | `/api/auth/login` | Public; returns a JWT |
| `POST` | `/api/students` | Admin |
| `GET` | `/api/students` | Authenticated; supports city, department, marks, age, sorting, and pagination filters |
| `GET` | `/api/students/:id` | Authenticated |
| `PUT` | `/api/students/:id` | Admin |
| `DELETE` | `/api/students/:id` | Admin |
| `GET` | `/health` | Health check |

### PowerShell examples

Log in and save the JWT for subsequent requests:

```powershell
$login = Invoke-RestMethod `
  -Uri "http://localhost:3000/api/auth/login" `
  -Method Post `
  -ContentType "application/json" `
  -Body (@{ email = "admin@example.com"; password = "YOUR_ADMIN_PASSWORD" } | ConvertTo-Json)

$token = $login.data.token
```

List students, optionally with filters:

```powershell
Invoke-RestMethod `
  -Uri "http://localhost:3000/api/students?city=Pune&minMarks=75&sort=marks&order=desc&page=1&limit=10" `
  -Headers @{ Authorization = "Bearer $token" }
```

Create a student:

```powershell
$student = @{
  name = "Sam Lee"
  email = "sam.lee@example.com"
  age = 20
  marks = 87.5
  city = "Pune"
  department = "Computer Science"
}

Invoke-RestMethod `
  -Uri "http://localhost:3000/api/students" `
  -Method Post `
  -Headers @{ Authorization = "Bearer $token" } `
  -ContentType "application/json" `
  -Body ($student | ConvertTo-Json)
```

## Troubleshooting

- **MongoDB connection fails:** Confirm MongoDB is running and `MONGODB_URI` in `.env` points to the right server and database.
- **Port is already in use:** Change `PORT` in `.env`, save it, and restart `npm run dev`. Open the site using the new port.
- **Admin login fails after changing `.env`:** The seed script does not reset an existing admin's password. Update the account password in MongoDB or provision a new admin using your local setup process.
- **Student list is empty:** The Mongoose collection is named `students` (plural). Run `npm run seed`, then refresh the page or the `students` collection in MongoDB Compass.
