# JavaShipped – Coffee Order Manager (MERN Stack)

Full-stack MERN application built with **React + Vite + TanStack Router** (`src/`), **Node.js + Express.js 5** (`server/`), **MongoDB + Mongoose** (`coffeeDB`), **JWT authentication**, and **bcrypt password hashing**.

## Project Structure

```text
├── src/                  # Frontend (React + Vite + TanStack Router)
│   ├── components/coffee/  # Shared UI components (DrinkCard, SiteChrome, StaffGate, StatusBadge)
│   ├── hooks/              # Auth state hook (use-staff)
│   ├── lib/                # API client, React Query definitions, coffee helpers
│   ├── routes/             # File-based pages (menu, order, status, track, kitchen, analytics, login)
│   └── test/               # Frontend unit/routing tests
├── public/               # Static assets & drink SVGs
├── server/               # Backend (Node.js + Express 5 + Mongoose)
│   ├── config/             # Environment config & MongoDB connection
│   ├── lib/                # Async handler, logger, DTO serializers
│   ├── middleware/         # JWT & staff role verification
│   ├── models/             # Mongoose schemas (Drink, Customer, Order, User)
│   ├── routes/             # REST APIs (/api/drinks, /api/orders, /api/analytics, /api/auth)
│   ├── __tests__/          # Backend integration tests (Supertest + mongodb-memory-server)
│   ├── app.ts              # Express app setup
│   ├── index.ts            # Server entry point & auto-seeding
│   └── seed.ts             # Standalone seed CLI
├── docker/               # Optional local MongoDB/Nginx Docker scripts
├── index.html            # Frontend HTML entry point
├── vercel.json           # Vercel SPA rewrite rule for client-side route refresh
└── .env.example          # Environment variable template
```

## Tech Stack

- **Frontend (`src/`):** React 19, Vite 8, TanStack Router (SPA), TanStack React Query, Tailwind CSS v4, custom JavaShipped CSS (`src/styles.css`)
- **Backend (`server/`):** Node.js 22, Express.js 5, Mongoose, `bcrypt`, `jsonwebtoken`, `cors`, `dotenv`, `zod`
- **Database:** MongoDB (`coffeeDB` with `drinks`, `customers`, `orders`, `users` collections)
- **Testing & Quality:** Vitest, Supertest, `mongodb-memory-server`, ESLint, Oxlint, TypeScript

## Features

- **Coffee Menu (`/menu`)**: Browse 6 seeded drinks (`Espresso`, `Americano`, `Cappuccino`, `Latte`, `Mocha`, `Cold Coffee`) fetched from `GET /api/drinks` with search, category chips, sorting, and stock availability filtering.
- **Order Placement (`/order/:drinkId`, `/order-confirmation`)**: Validates 10-digit mobile numbers and order fields, performs atomic conditional stock deduction (`stock >= quantity`) to prevent overselling, upserts customers, and creates orders in `Received` status.
- **Live Order Tracking & Cancellation (`/status`, `/track/:orderId`)**: Customers look up orders via `GET /api/orders/customer/:mobile` (5s auto-refresh) or order ID (3s auto-refresh) and can cancel orders still in `Received` status (`DELETE /api/orders/:id`, restoring drink stock).
- **Staff Auth (`/login`, `/reset-password`)**: Staff registration with `bcrypt` password hashing, JWT login, and a development-only password-reset token flow (disabled/hidden when `NODE_ENV=production`).
- **Kitchen Board (`/kitchen`) & Analytics (`/analytics`)**: Staff-only routes guarded by JWT + `staff` role middleware, enforcing one-step order progression (`Received` → `Being Prepared` → `Delivered` via `PATCH /api/orders/:id/status`) and aggregating order/sales metrics via MongoDB aggregation (`GET /api/analytics`).

## Deployment Architecture (Works With or Without Docker)

- **GitHub Cloud Deployment (No Docker Required):** Import this repository directly from GitHub into **Render** (Node.js runtime), **Vercel** (`vercel.json` included for SPA refresh routing), and **MongoDB Atlas**.
- **Optional Local / Docker Setup:** The Docker files (`Dockerfile`, `docker-compose.yml`, `docker/mongo-init.js`, `docker/seed.mongosh.js`, `docker/nginx.conf`) can be used optionally for containerized local development, or ignored completely when deploying from GitHub.

## Quick Start (Docker Compose – Optional Local Containers)

Start MongoDB (with `mongosh` initialization + persistent volume `mongo_data`), the Express 5 API, and the Nginx-served Vite frontend:

```bash
cp .env.example .env
docker compose up --build
```

Services:
- **Frontend:** `http://localhost:8080`
- **Backend API:** `http://localhost:5000/api/health`
- **MongoDB:** `mongodb://localhost:27017/coffeeDB`

To run the standalone `mongosh` seed script manually against the running MongoDB container:

```bash
docker exec -i javashipped-mongo mongosh "mongodb://localhost:27017/coffeeDB" < docker/seed.mongosh.js
```

To stop containers while preserving database data in the `mongo_data` volume:

```bash
docker compose down
```

## Local Development (MongoDB in Docker + Local Node/Vite)

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start only the MongoDB container with healthcheck and `mongosh` initialization:
   ```bash
   docker compose up -d mongo
   ```
4. Seed drinks and the initial staff account (`bcrypt`-hashed password):
   ```bash
   npm run seed
   ```
5. Start both the Express 5 API (`:5000`) and Vite dev server (`:5173` with `/api` proxy):
   ```bash
   npm run dev
   ```

Default seeded staff credentials (configurable via `.env` before running `npm run seed`):
- Email: `barista@javashipped.local`

## Scripts

```bash
npm run dev           # Run Express 5 API + Vite frontend concurrently
npm run dev:server    # Run Express 5 API with tsx watch
npm run dev:client    # Run Vite dev server
npm run seed          # Seed 6 drinks, staff invites, and initial staff user
npm run test          # Run frontend + backend (real MongoDB) Vitest suites
npm run lint          # Run ESLint + Oxlint strict checks
npm run build         # Build Vite client (dist/) + TypeScript server (dist/server/)
npm run start         # Run compiled production Express server (node dist/server/index.js)
```

## Development vs. Production Password Reset

- **Development (`NODE_ENV !== "production"`)**: `POST /api/auth/forgot-password` generates a SHA-256-hashed, 30-minute expiring reset token and returns `devResetToken` / `devResetPath` so `/login` displays a direct reset link without requiring an SMTP server.
- **Production (`NODE_ENV === "production"`)**: `POST /api/auth/forgot-password` never returns reset tokens or reveals account existence in HTTP responses; it returns only the generic confirmation notice.

## Production Deployment

1. **MongoDB Atlas**:
   - Create a cluster, allow Render's outbound IPs (or `0.0.0.0/0` with strong DB user credentials), and copy your `mongodb+srv://...` connection string.
   - Optionally seed via `mongosh`:
     ```bash
     mongosh "mongodb+srv://<user>:<password>@<cluster>.mongodb.net/coffeeDB" docker/seed.mongosh.js
     ```
2. **Backend on Render (Import from GitHub):**
   - Create a **Web Service** in Render connected to your GitHub repository.
   - **Build Command:** `npm ci --include=dev && npm run build:server`
   - **Start Command:** `npm run start`
   - **Health Check Path:** `/api/health`
   - Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN=https://your-frontend-domain.vercel.app`, `INITIAL_STAFF_EMAIL`, `INITIAL_STAFF_PASSWORD`, `AUTO_SEED=true`.
3. **Frontend on Vercel (Import from GitHub):**
   - Import the same GitHub repository in Vercel (auto-detects Vite; `vercel.json` handles SPA refresh routing).
   - **Build Command:** `npm run build:client`
   - **Output Directory:** `dist`
   - **Environment Variable:** `VITE_API_URL=https://your-render-api.onrender.com`
