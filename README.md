# FashionHub - Ladies Garment E-Commerce Platform

A full-stack e-commerce platform for ladies' garments built with **Angular 18**, **Node.js/Express**, and **MySQL** — designed for academic/mission projects.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Angular 18, TypeScript, Bootstrap, RxJS, JWT |
| Backend | Node.js, Express.js, JWT, Bcrypt, Multer |
| Database | MySQL |
| Payments | Razorpay, Stripe, COD |

## Project Structure

```
fashionhub/
├── backend/          # Node.js REST API (149 endpoints)
│   ├── config/       # Database & app configuration
│   ├── controllers/  # Business logic (14 modules)
│   ├── middleware/   # Auth, validation, upload, error handling
│   ├── routes/       # API route definitions
│   ├── scripts/      # Database seed script
│   └── uploads/      # File uploads
├── frontend/         # Angular 18 SPA
│   └── src/app/
│       ├── core/     # Services, guards, interceptors, models
│       ├── shared/   # Header, footer components
│       ├── layouts/  # Customer, admin, auth layouts
│       ├── modules/  # Auth, home, products, cart, checkout, orders
│       └── admin/    # Admin dashboard, products, orders, users
└── database/         # MySQL schema (16 tables)
```

## Prerequisites

- Node.js 18+
- MySQL 8+
- npm

## Setup Instructions

### 1. Database Setup

```bash
# Login to MySQL and run the schema
mysql -u root -p < database/schema.sql
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your MySQL credentials

npm install
npm run seed    # Seed sample data
npm run dev     # Start on http://localhost:3000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm start       # Start on http://localhost:4200
```

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@fashionhub.com | admin123 |
| Customer | customer@fashionhub.com | customer123 |

## API Base URL

```
http://localhost:3000/api/v1
```

### Key API Modules

- **Auth** — Register, Login, JWT, Profile (15 APIs)
- **Products** — CRUD, Search, Filter, Variants (25 APIs)
- **Categories** — Sarees, Kurtis, Dresses, etc. (10 APIs)
- **Cart & Wishlist** — Add, Update, Remove (16 APIs)
- **Orders** — Place, Track, Cancel, Return (15 APIs)
- **Payments** — Razorpay, Stripe, COD (10 APIs)
- **Admin** — Dashboard, Reports, Analytics (12 APIs)

## Features

### Customer
- Browse products by category (Sarees, Kurtis, Dresses, Tops, Jeans, Western Wear)
- Search & filter by price, size, color, brand
- Shopping cart & wishlist
- Checkout with address & payment (COD/Razorpay)
- Order tracking & history
- User profile management

### Admin
- Dashboard with revenue, orders, users stats
- Product management
- Order management (confirm, ship, deliver)
- User management
- Sales reports & analytics

## Database Tables (16)

users, categories, brands, products, product_images, product_variants, addresses, cart, wishlist, orders, order_items, payments, coupons, reviews, banners, notifications

## Development

```bash
# Backend with auto-reload
cd backend && npm run dev

# Frontend with hot reload
cd frontend && npm start
```

## License

Academic / Educational Project
