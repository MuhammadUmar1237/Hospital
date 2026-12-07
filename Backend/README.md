# MediCore Backend

Express API backed by MongoDB Atlas. Patient and hospital data routes require a JWT.

The source is split by responsibility: patient request handlers live in `src/controllers/patient.controller.js`, the patient schema in `src/models/patient.model.js`, and its endpoints in `src/routes/patient.routes.js`. App setup, database connection, auth middleware and shared API errors are in their own modules under `src/`.

## Run locally

```powershell
cd "C:\Users\Muhammad Umar\OneDrive\Desktop\New folder\Second Project\Backend"
npm install
npm run dev
```

The API listens on `http://localhost:5000`. Check `http://localhost:5000/api/health` for the database connection status.

MongoDB Atlas must allow the computer's IP address in Network Access. Connection settings and random application secrets are stored in the ignored `.env` file.

## Initial administrator

Register the first administrator from the frontend sign-up page, or with `POST /api/auth/register` using JSON fields `fullName`, `email`, and `password` (at least 8 characters). The default password policy also requires an uppercase letter, a lowercase letter, a number, and a symbol. Later public registrations require account creation to be enabled by an administrator.

Login with `POST /api/auth/login` using `email` and `password`. Send the returned token on protected API requests:

```http
Authorization: Bearer <token>
```

## API routes

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/dashboard`
- CRUD routes: `/api/patients`, `/api/doctors`, `/api/departments`, `/api/appointments`, `/api/staff`, `/api/nurses`, `/api/medical-records`, `/api/prescriptions`, `/api/laboratory`, `/api/pharmacy`, `/api/billing`, `/api/rooms`, `/api/emergency`, `/api/reports`, `/api/settings`
- List endpoints support `page`, `limit` (maximum 100), and `search`; several status-based lists also support `status`.
- Deleting records requires an administrator token.

Create records with the camelCase field names corresponding to the UI labels. List responses include `data` and `pagination`; create and update responses include `data`.
