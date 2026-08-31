# AURA NOIR &bull; Haute Technology Luxury E-Commerce Monorepo

> An uncompromising, production-ready full-stack enterprise e-commerce platform blending avant-garde luxury aesthetics with high-precision engineering, real-time telemetry, robust RBAC administration, phone OTP authentication, official Razorpay payments, and Cloudinary media optimization.

---

## Architecture Overview

```
ecommerce-monorepo/
├── frontend/                     # React 18 + Vite + Tailwind + TanStack Query + Three.js
│   ├── src/
│   │   ├── api/                 # Axios client, REST queries, and mutations
│   │   ├── components/          # Design system, 3D Hero, ProductCard, Navbar, Footer
│   │   ├── pages/               # Storefront, Catalog, Details, Cart, Wishlist, Checkout, Tracking, Admin
│   │   ├── router/              # React Router DOM (v7) with RBAC & Auth Route Guards
│   │   ├── store/               # Zustand global store (Cart, Wishlist, Theme, Telemetry)
│   │   └── types/               # TypeScript contracts across catalog, orders, and payment
│   ├── vercel.json              # Vercel SPA routing rewrite configuration
│   └── .env.example             # Public frontend environment template
├── backend/                      # Node.js + Express + TypeScript + Mongoose + Socket.IO
│   ├── src/
│   │   ├── config/              # Atlas DB retry logic, CORS, Socket.IO, Env validation
│   │   ├── controllers/         # Health, Products, Cart, Payments, Orders, Admin, Auth
│   │   ├── middleware/          # JWT auth, RBAC, Rate limiters, Error handling, Audit logger
│   │   ├── models/              # User, Product, Order, AuditLog Mongoose schemas
│   │   ├── routes/              # Express route trees (/api/v1/*)
│   │   ├── services/            # Payment (Razorpay SDK), Orders, Real-time Socket, Cloudinary, OTP
│   │   └── server.ts            # HTTP server, WebSocket attachment, and graceful shutdown
│   ├── render.yaml              # Render production web service blueprint
│   └── .env.example             # Backend secret environment template
├── tests/
│   └── e2e/                     # Playwright cross-browser end-to-end test suite
├── .github/
│   └── workflows/ci.yml         # GitHub Actions CI/CD automated pipeline
├── playwright.config.ts         # Playwright test runner configuration
└── package.json                 # npm Workspaces root orchestration
```

---

## Key Modules & Capabilities

### 1. Storefront & Catalog
- **Three.js Interactive Hero**: 3D geometric wireframe rendering with ambient light, responsive canvas, and cursor interaction.
- **Search & Advanced Filtering**: Multi-attribute filtering across category, brand, price slider, minimum customer rating, stock availability, and sorting (Featured, Price, Rating, Newest).
- **Product Details & Variants**: SKU resolution, dynamic variant selection (finish, caliber, band), live stock checking, image zoom lightbox, and technical specification tables.

### 2. Cart, Wishlist & Multi-Step Checkout
- **Cart Lifecycle**: Add, remove, update quantity with live stock boundaries, guest-to-patron cart merging, automatic server-side recalculation of subtotal, luxury tax (18%), and white-glove courier shipping.
- **Wishlist**: Persistent wishlist with one-click "Move to Cart" item transfer.
- **4-Step Checkout**:
  1. Shipping Address (with saved addresses and client validation)
  2. Delivery Method (Priority Insured White-Glove Courier)
  3. Order Review & Final Pricing
  4. Payment Preparation

### 3. Payment Gateway (Razorpay)
- **Official SDK Integration**: Zero dependency on third-party plugins; uses native `razorpay` Node.js SDK.
- **Server Price Recalculation**: Amounts are computed exclusively on the backend prior to order creation to prevent client-side price tampering.
- **Cryptographic Verification**: Strict HMAC-SHA256 signature verification (`POST /api/v1/payments/verify`) using `RAZORPAY_KEY_SECRET`.
- **Webhook Telemetry**: `POST /api/v1/payments/webhook` with raw payload HMAC verification and duplicate event idempotency.

### 4. Real-Time Order Telemetry (Socket.IO)
- **State Machine**: `ORDER_PLACED` &rarr; `PAYMENT_CONFIRMED` &rarr; `PROCESSING` &rarr; `PACKED` &rarr; `SHIPPED` &rarr; `OUT_FOR_DELIVERY` &rarr; `DELIVERED`.
- **Rooms & Live Updates**: Secure room isolation (`user:<userId>` and `order:<orderId>`). Authorized status changes instantly notify the customer's browser without page reload.
- **Interactive Visual Timeline**: Real-time progress tracker with timestamps, geographic locations, and audit notes.

### 5. RBAC Admin Command Center
- **Access Guard**: Role-based access control requiring `ADMIN` clearance via JWT tokens.
- **Catalog Management**: Full CRUD operations for products, real-time inventory adjustments, and category classifications.
- **Order Management**: Inspect orders, manually advance delivery milestones, inspect payment logs, and trigger simulation steps.
- **Customer Directory**: Inspect registered users and toggle account status (`ACTIVE` / `SUSPENDED`).
- **Audit Logging**: Immutable logging for all administrative modifications (`PRODUCT_CREATE`, `STOCK_UPDATE`, etc.).

### 6. Authentication & Security
- **Dual Authentication Modes**:
  - Email + PBKDF2 Password authentication for administrative personnel.
  - 6-Digit Phone OTP authentication for luxury patrons with single-use replay protection and 300-second expiration.
- **Rate Limiting**: `express-rate-limit` protecting API routes (500 req/15 min) and authentication endpoints (30 req/15 min).
- **Hardened HTTP**: Helmet security headers, CORS origin whitelisting, and strict request body limits.
- **Cloudinary Image Asset Pipeline**: Automatic WebP/AVIF format optimization, dynamic quality transforms, and secure cloud deletion.

---

## Getting Started

### 1. Prerequisites
- **Node.js**: >= 18.0.0
- **npm**: >= 9.0.0
- **MongoDB**: Local MongoDB instance or MongoDB Atlas connection string.

### 2. Installation
```bash
git clone https://github.com/your-org/ecommerce-monorepo.git
cd ecommerce-monorepo
npm install
```

### 3. Environment Setup
Create environment files from templates:
```bash
# Backend Environment
cp backend/.env.example backend/.env

# Frontend Environment
cp frontend/.env.example frontend/.env
```

### 4. Running the Development Application
Start frontend and backend concurrently:
```bash
npm run dev
```
- **Storefront**: `http://localhost:5173`
- **Admin Command Center**: `http://localhost:5173/admin`
- **Backend API**: `http://localhost:5000/api/v1`
- **Health Check**: `http://localhost:5000/api/v1/health`

---

## Testing & Quality Assurance

### Automated Test Commands
```bash
# 1. Run all unit and integration tests (Vitest across backend & frontend)
npm run test

# 2. Run Playwright end-to-end browser tests
npm run test:e2e

# 3. Verify code style and linting (ESLint across all workspaces)
npm run lint

# 4. Compile and verify production builds
npm run build
```

---

## Production Deployment Guide

### 1. Database & Cloud Services Setup

#### A. MongoDB Atlas
1. Create a free or dedicated cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Network Access**, whitelist your backend IP or `0.0.0.0/0` (with strong DB credentials).
3. Under **Database Access**, create a user with read/write privileges.
4. Copy the connection string: `mongodb+srv://<username>:<password>@cluster.mongodb.net/auranoir?retryWrites=true&w=majority`.

#### B. Cloudinary Media Service
1. Create an account on [Cloudinary](https://cloudinary.com/).
2. Navigate to your Dashboard and copy:
   - Cloud Name
   - API Key
   - API Secret
3. Configure these into your backend environment.

#### C. Razorpay Gateway (Test to Live)
1. Sign up on [Razorpay](https://razorpay.com/).
2. Navigate to **Settings &rarr; API Keys** to generate `Key ID` and `Key Secret`.
3. Under **Settings &rarr; Webhooks**, add an endpoint pointing to `https://<your-backend-domain>/api/v1/payments/webhook` with the `payment.captured` event and configure a Webhook Secret.

---

### 2. Backend Deployment (Render)

1. Connect your GitHub repository to [Render](https://render.com/).
2. Create a new **Web Service** using the root directory `backend`:
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/v1/health`
3. Configure Backend Environment Variables in Render:
   - `NODE_ENV`: `production`
   - `PORT`: `10000` (Render default) or `5000`
   - `MONGODB_URI`: `<Your MongoDB Atlas connection URI>`
   - `JWT_SECRET`: `<64-character random cryptographic string>`
   - `CORS_ORIGIN`: `https://<your-frontend-domain>.vercel.app`
   - `FRONTEND_URL`: `https://<your-frontend-domain>.vercel.app`
   - `RAZORPAY_KEY_ID`: `<Your Razorpay Key ID>`
   - `RAZORPAY_KEY_SECRET`: `<Your Razorpay Key Secret>`
   - `RAZORPAY_WEBHOOK_SECRET`: `<Your Razorpay Webhook Secret>`
   - `CLOUDINARY_CLOUD_NAME`: `<Your Cloudinary Cloud Name>`
   - `CLOUDINARY_API_KEY`: `<Your Cloudinary API Key>`
   - `CLOUDINARY_API_SECRET`: `<Your Cloudinary API Secret>`

---

### 3. Frontend Deployment (Vercel)

1. Connect your repository to [Vercel](https://vercel.com/).
2. Set **Root Directory** to `frontend`.
3. Build Settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Configure Frontend Environment Variables in Vercel:
   - `VITE_API_BASE_URL`: `https://<your-render-backend-domain>/api/v1`
   - `VITE_SOCKET_URL`: `https://<your-render-backend-domain>`
   - `VITE_RAZORPAY_KEY_ID`: `<Your Razorpay Key ID>`
5. Deploy. The `frontend/vercel.json` rewrite file handles SPA client-side routing automatically.

---

## Seed Accounts

For evaluation and administrative demonstration:

| Role | Email / Identifier | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Admin Executive** | `admin@auranoir.luxury` | `AuraAdmin#2026` | Full Atelier Command Center, Catalog CRUD, Order Management, Customer Directory |
| **Luxury Patron** | `+1 (555) 019-2834` | OTP via `/api/v1/auth/otp/send` | Customer Account, Wishlist, Checkout, Consignment Telemetry |

---

## License & Compliance
Proprietary luxury software architecture. All rights reserved &copy; 2026 AURA NOIR ATELIER INC.
