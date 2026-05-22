# Loan Prediction Application

This project is a two-interface loan eligibility workflow:

- Client interface: the borrower submits identity, income, debt, credit, and loan details.
- Banker interface: the banker reviews submissions and clicks `Check eligibility`.
- Backend: Node.js, Express, MongoDB, and a deterministic tree-based decision engine.
- Frontend: React with Vite.

## Project Plan

1. Data collection
   - Borrower details: name, email, phone, address.
   - Financial details: employment type, employer, monthly income, monthly debt, credit score, dependents, missed payments, bankruptcy history.
   - Loan details: amount, term, purpose, and collateral value.

2. Client workflow
   - Client logs in with a client user ID and password.
   - Client submits the form.
   - API stores the application as `pending`.
   - Client receives a reference ID.
   - Client can later check acknowledgement status using reference ID and email.

3. Banker workflow
   - Admin/banker logs in with an admin user ID and password.
   - Banker opens the queue of applications.
   - Banker clicks `Check eligibility`.
   - API runs the decision tree and stores the result.
   - Banker sees eligibility, risk level, score, metrics, and decision reasons.
   - Client acknowledgement becomes available immediately.

4. Decision tree
   - Rejects immediately for high-risk hard stops like bankruptcy, very low credit score, high debt-to-income, excessive requested loan amount, or repeated missed payments.
   - Scores softer factors such as fair credit, elevated debt ratio, variable income, collateral, and dependent count.
   - Produces one of:
     - `approve`: eligible and safe.
     - `manual_review`: not auto-approved, medium risk.
     - `decline`: not eligible, risky.

5. Database design
   - One `LoanApplication` collection stores borrower data, financial data, loan data, banker decision, status, and acknowledgement.

## Folder Structure

```text
loan_project/
  client/                 React Vite frontend
  server/                 Node Express backend
    src/config/           MongoDB connection
    src/models/           Mongoose schemas
    src/routes/           API routes
    src/services/         Decision tree logic
```

## API Endpoints

- `POST /api/applications` creates a client application.
- `POST /api/auth/login` validates admin or client login credentials.
- `GET /api/applications` lists applications for the banker.
- `POST /api/applications/:id/check-eligibility` runs the tree-based algorithm.
- `GET /api/applications/:id/acknowledgement?email=user@example.com` returns client acknowledgement.
- `GET /api/health` checks API status.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `server/.env` from `server/.env.example`:

```bash
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/loan_prediction
CLIENT_URL=http://localhost:5173
ADMIN_USER_ID=admin
ADMIN_PASSWORD=admin123
CLIENT_USER_ID=client
CLIENT_PASSWORD=client123
```

3. Start MongoDB locally, then run the app:

```bash
npm run dev
```

4. Open the frontend:

```text
http://localhost:5173
```

The API runs at:

```text
http://localhost:5000
```

## Demo Login

- Admin interface: `admin` / `admin123`
- Client interface: `client` / `client123`

You can change these credentials in `server/.env`.
