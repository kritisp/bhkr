# JavaShipped – Coffee Order Manager (MERN Stack)

Full-stack MERN application built with **React + Vite + TanStack Router**, **Node.js + Express.js 5**, **MongoDB + Mongoose**, **JWT authentication**, and **bcrypt password hashing**, with Docker support for local MongoDB development and deployment configs for Render, Vercel/Netlify, and MongoDB Atlas.

## Tech Stack

- **Frontend:** React 19, Vite 8, TanStack Router (SPA), TanStack React Query, Tailwind CSS v4, custom JavaShipped CSS (`src/styles.css`)
- **Backend:** Node.js 22, Express.js 5, Mongoose, `bcrypt`, `jsonwebtoken`, `cors`, `dotenv`, `zod`
- **Database:** MongoDB 8 (Docker local container with persistent volume + `mongosh` init/seed scripts; MongoDB Atlas in production)
- **Testing & Quality:** Vitest, Supertest, `mongodb-memory-server`, ESLint, Oxlint, TypeScript

## Features

- **Coffee Menu (`/menu`)**: Browse 6 seeded drinks (`Espresso`, `Americano`, `Cappuccino`, `Latte`, `Mocha`, `Cold Coffee`) with search, category chips, sorting, and stock availability filtering.
- **Order Placement (`/order/:drinkId`, `/order-confirmation`)**: Validates 10-digit mobile numbers and order fields, performs atomic conditional stock deduction (`stock >= quantity`) to prevent overselling, upserts customers, and creates orders in `Received` status.
- **Live Order Tracking & Cancellation (`/status`, `/track/:orderId`)**: Customers look up orders by 10-digit mobile number (5s auto-refresh) or order ID (3s auto-refresh) and can cancel orders still in `Received` status (automatically restoring drink stock).
- **Staff Auth (`/login`, `/reset-password`)**: Invited-staff registration with `bcrypt` password hashing, JWT login, and a development-only password-reset token flow (disabled/hidden when `NODE_ENV=production`).
- **Kitchen Board (`/kitchen`) & Analytics (`/analytics`)**: Staff-only routes guarded by JWT + `staff` role middleware, enforcing one-step order progression (`Received` → `Being Prepared` → `Delivered`) and summarizing order/sales metrics.

## Deployment Architecture (Works With or Without Docker)

- **GitHub Cloud Deployment (No Docker Required):** Push this repository to GitHub and deploy natively using **Render** (`render.yaml`, Node.js runtime), **Vercel** (`vercel.json`) or **Netlify** (`netlify.toml`), and **MongoDB Atlas**.
- **Optional Local / Docker Setup:** The Docker files (`Dockerfile`, `docker-compose.yml`, `docker/mongo-init.js`, `docker/seed.mongosh.js`, `docker/nginx.conf`) remain in the repository and can be used optionally for containerized local development, or ignored completely when running natively or deploying from GitHub.

## Quick Start (Docker Compose – Optional Local Containers)

Start MongoDB (with `mongosh` initialization + persistent volume `mongo_data`), the Express 5 API, and the Nginx-served Vite frontend:

```bash
cp .env.example .env
docker compose up --build
```

Services:
- **Frontend:** `http://localhost:8080`
- **Backend API:** `http://localhost:5000/api/health`
- **MongoDB:** `mongodb://localhost:27017/javashipped`

To run the standalone `mongosh` seed script manually against the running MongoDB container:

```bash
docker exec -i javashipped-mongo mongosh "mongodb://localhost:27017/javashipped" < docker/seed.mongosh.js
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
4. Seed drinks, staff invites, and the initial staff account (`bcrypt`-hashed password):
   ```bash
   npm run seed
   ```
5. Start both the Express 5 API (`:5000`) and Vite dev server (`:5173` with `/api` proxy):
   ```bash
   npm run dev
   ```

Default seeded staff credentials (configurable via `.env` before running `npm run seed`):
- Email: `barista@javashipped.local`
- Invited registration emails: `barista@javashipped.local`, `staff@javashipped.local`, `kitchen@javashipped.local` (or comma-separated `STAFF_INVITE_EMAILS`)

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
     mongosh "mongodb+srv://<user>:<password>@<cluster>.mongodb.net/javashipped" docker/seed.mongosh.js
     ```
2. **Backend on Render** (`render.yaml` included):
   - Connect your GitHub repository to Render (`render.yaml` configures `npm ci --include=dev && npm run build:server` and `npm run start`).
   - Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN=https://your-frontend-domain.vercel.app`, `INITIAL_STAFF_EMAIL`, `INITIAL_STAFF_PASSWORD`.
   - Health check path: `/api/health`.
3. **Frontend on Vercel or Netlify** (`vercel.json` and `netlify.toml` included):
   - Build command: `npm run build:client`
   - Output directory: `dist`
   - Environment variable: `VITE_API_URL=https://your-render-api.onrender.com`
