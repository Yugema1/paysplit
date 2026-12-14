# PaySplit

PaySplit is a salary allocation and financial management application designed to help users organize income into wallets, manage beneficiaries, configure split rules, and review transaction records.

## Features

- User registration and login
- Dashboard for financial activity
- Wallet creation and management
- Beneficiary management
- Salary split rule management
- Transaction history and details
- Responsive React frontend
- FastAPI backend
- PostgreSQL database

## Technology Stack

**Frontend:** React, TypeScript, Vite, Tailwind CSS

**Backend:** Python, FastAPI, SQLAlchemy, Alembic

**Database:** PostgreSQL

## Project Structure

- `frontend/` — React application
- `backend/` — FastAPI application and database migrations
- `docs/` — Project documentation

## Local Development

### Backend

1. Open the backend directory.
2. Create and activate a Python virtual environment.
3. Install dependencies:

   `pip install -r requirements.txt`

4. Configure the environment variables using `backend/.env.example`.
5. Run database migrations:

   `alembic upgrade head`

6. Start the API:

   `uvicorn app.main:app --reload`

### Frontend

1. Open the frontend directory.
2. Install dependencies:

   `npm install`

3. Configure `VITE_API_BASE_URL` using `frontend/.env.example`.
4. Start the development server:

   `npm run dev`

## Deployment

The frontend can be deployed to Vercel, the backend to Render, and PostgreSQL hosted by a managed database provider.

Configure production environment variables in the hosting dashboards. Never commit secret keys, passwords, or database credentials.

## Important Notice

PaySplit is currently a development project. Payment processing and identity verification must only be enabled through properly configured, provider-approved sandbox integrations until production requirements have been met.
