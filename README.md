# TICKETRA — Event Ticket Booking System

Full-stack Event Ticket Booking System built with NestJS 11, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL 16, React 19, Vite 8, React Router 7, TanStack Query 5, and Tailwind CSS 4.

## Prerequisites

- **Node.js** `22.12+` (see `.nvmrc`)
- **npm** `10+`
- **Docker** & **Docker Compose** (for PostgreSQL 16)

## Local Development Setup

1. **Copy environment variables:**

   ```bash
   cp .env.example .env
   ```

2. **Start PostgreSQL 16:**

   ```bash
   docker compose up -d
   ```

3. **Backend setup (`backend/`):**

   ```bash
   cd backend
   npm install
   npx prisma migrate deploy
   npm run db:generate
   npm run start:dev
   ```

   - API base URL: `http://localhost:3000/api`
   - Health check: `GET http://localhost:3000/api/health`
   - Swagger UI: `http://localhost:3000/api/docs`

4. **Frontend setup (`frontend/`):**

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   - Frontend URL: `http://localhost:5173`

## Running Tests

### Backend (Jest + Supertest)

```bash
cd backend
npm test
```

### Frontend (Vitest + React Testing Library)

```bash
cd frontend
npm test
```

## My AI Usage

*(To be completed with full tool usage reflections and verified commit/prompt references in M8.)*
