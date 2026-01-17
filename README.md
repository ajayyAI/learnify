<p align="center">
  <img src="app/public/logo.png" alt="Learnify Logo" height="80" />
</p>

<h1 align="center">Learnify</h1>

<p align="center">
  <strong>A modern, full-stack Learning Management System (LMS) built with Next.js 15 and NestJS</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15.2-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/NestJS-10-red?style=flat-square&logo=nestjs" alt="NestJS" />
  <img src="https://img.shields.io/badge/Prisma-6-teal?style=flat-square&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-blue?style=flat-square&logo=typescript" alt="TypeScript" />
</p>

---

## 🎯 Overview

Learnify is a production-ready Learning Management System that enables course creators to build, manage, and sell online courses with integrated video streaming, payment processing, and certificate generation.

### ✨ Key Features

| Feature | Description |
|---------|-------------|
| 📚 **Course Management** | Create courses with chapters, lessons, and rich content using a TipTap-based editor |
| 🎬 **Video Streaming** | HLS video delivery via Mux with playback tracking and resume functionality |
| 💳 **Payment Integration** | Razorpay payment gateway with refund support |
| 🎓 **Certificates** | Auto-generated PDF certificates upon course completion |
| 👥 **Multi-Role System** | Admin, Instructor, Student, and Support roles with granular permissions |
| 📊 **Analytics Dashboard** | Track enrollments, revenue, and student progress |
| 🔔 **Notifications** | In-app notification system for course updates |
| ⭐ **Reviews & Ratings** | Student review system with moderation |

---

## 🏗️ Architecture

```
learnify/
├── api/                    # NestJS Backend API
│   ├── src/
│   │   ├── core/           # Core utilities, guards, decorators
│   │   ├── features/       # Feature modules
│   │   │   ├── admin/              # Admin operations
│   │   │   ├── assets/             # File/media asset management
│   │   │   ├── auth/               # Authentication (Better Auth)
│   │   │   ├── course-management/  # Courses, chapters, lessons
│   │   │   ├── mux/                # Video processing & streaming
│   │   │   ├── payment/            # Razorpay integration
│   │   │   ├── review/             # Course reviews
│   │   │   ├── notification/       # In-app notifications
│   │   │   └── support/            # Contact & feedback
│   │   └── infrastructure/  # Database, email, storage
│   └── prisma/              # Database schema & migrations
│
└── app/                     # Next.js Frontend
    └── src/
        ├── app/
        │   ├── (admin)/     # Admin dashboard
        │   ├── (auth)/      # Login, signup, password reset
        │   ├── (landing)/   # Public pages (home, courses, about)
        │   ├── (student)/   # Student portal
        │   └── course/      # Course player & consumption
        ├── components/      # Reusable UI components
        ├── hooks/           # Custom React hooks
        ├── services/        # API client services
        └── lib/             # Utilities & configurations
```

---

## 🛠️ Tech Stack

### Backend (API)
| Technology | Purpose |
|------------|---------|
| [NestJS](https://nestjs.com/) | Node.js framework with modular architecture |
| [Prisma](https://prisma.io/) | Type-safe ORM with PostgreSQL |
| [Better Auth](https://better-auth.com/) | Authentication library with session management |
| [Mux](https://mux.com/) | Video encoding, hosting & HLS streaming |
| [Razorpay](https://razorpay.com/) | Payment processing (India-focused) |
| [Cloudflare R2](https://cloudflare.com/r2/) | Object storage for assets |
| [Resend](https://resend.com/) | Transactional email service |
| [Pino](https://getpino.io/) | Structured logging |
| [Swagger/Scalar](https://scalar.com/) | API documentation |

### Frontend (App)
| Technology | Purpose |
|------------|---------|
| [Next.js 15](https://nextjs.org/) | React framework with App Router |
| [React 19](https://react.dev/) | UI library |
| [TailwindCSS](https://tailwindcss.com/) | Utility-first CSS |
| [Radix UI](https://radix-ui.com/) | Accessible component primitives |
| [TanStack Query](https://tanstack.com/query/) | Server state management |
| [React Hook Form](https://react-hook-form.com/) | Form handling with Zod validation |
| [TipTap](https://tiptap.dev/) | Rich text editor for content |
| [Mux Player](https://docs.mux.com/guides/mux-player) | Video player component |
| [Recharts](https://recharts.org/) | Dashboard charts |
| [Zustand](https://zustand.docs.pmnd.rs/) | Client state management |

### Observability
| Tool | Purpose |
|------|---------|
| [Sentry](https://sentry.io/) | Error tracking & performance monitoring |
| [PostHog](https://posthog.com/) | Product analytics |
| [Better Stack](https://betterstack.com/) | Log management |

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm
- PostgreSQL database (or [Neon](https://neon.tech/) serverless)
- Cloudflare R2 bucket
- Mux account
- Razorpay account

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/learnify.git
cd learnify

# Install API dependencies
cd api && pnpm install

# Install App dependencies
cd ../app && pnpm install
```

### 2. Configure Environment

```bash
# API configuration
cp api/.env.example api/.env

# App configuration
cp app/.env.example app/.env
```

Edit both `.env` files with your credentials:

<details>
<summary><strong>API Environment Variables</strong></summary>

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | R2 storage credentials |
| `MUX_TOKEN_ID` / `MUX_TOKEN_SECRET` | Mux API credentials |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay API keys |
| `RESEND_API_KEY` | Email service API key |
| `BETTER_AUTH_SECRET` | Auth session secret |

</details>

<details>
<summary><strong>App Environment Variables</strong></summary>

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_APP_URL` | Frontend URL (e.g., `http://localhost:3002`) |
| `NEXT_PUBLIC_BACKEND_URL` | API URL (e.g., `http://localhost:3001`) |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public Razorpay key |
| `SENTRY_DSN` | Sentry error tracking |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog analytics key |

</details>

### 3. Setup Database

```bash
cd api

# Generate Prisma client
pnpm prisma:generate

# Push schema to database
pnpm prisma:push

# (Optional) Seed with sample data
pnpm prisma:seed
```

### 4. Run Development Servers

```bash
# Terminal 1: API (runs on port 3001)
cd api && pnpm dev

# Terminal 2: App (runs on port 3002)
cd app && pnpm dev
```

Visit:
- **App**: http://localhost:3002
- **API Docs**: http://localhost:3001/docs

---

## 📁 Database Schema

The Prisma schema defines these core models:

| Model | Description |
|-------|-------------|
| `User` | Users with roles (Admin, Instructor, Student, Support) |
| `Course` | Courses with pricing, categories, and metadata |
| `CourseChapter` | Ordered chapters within a course |
| `Lesson` | Video or document lessons with content |
| `Enrollment` | Student enrollments with progress tracking |
| `Payment` | Payment records with Razorpay integration |
| `Certificate` | Generated certificates with PDF storage |
| `CourseReview` | Student reviews and ratings |
| `Asset` | Media files stored in R2 with Mux integration |
| `Notification` | In-app notifications |

---

## 📜 Available Scripts

### API (`/api`)

| Script | Command | Description |
|--------|---------|-------------|
| Dev | `pnpm dev` | Start in watch mode |
| Build | `pnpm build` | Compile for production |
| Start | `pnpm start` | Run production build |
| Lint | `pnpm check:fix` | Lint & fix with Biome |
| Test | `pnpm test` | Run unit tests |
| DB Studio | `pnpm prisma:studio` | Open Prisma Studio |
| Migrate | `pnpm migrate` | Create new migration |

### App (`/app`)

| Script | Command | Description |
|--------|---------|-------------|
| Dev | `pnpm dev` | Start Next.js dev server |
| Build | `pnpm build` | Build for production |
| Analyze | `pnpm analyze` | Analyze bundle size |
| Lint | `pnpm check:fix` | Lint & fix with Biome |

---

## 🐳 Docker

Both services include production-ready Dockerfiles:

```bash
# Build API
cd api && docker build -t learnify-api .

# Build App
cd app && docker build -t learnify-app .
```

---

## 🔐 User Roles & Permissions

| Role | Capabilities |
|------|--------------|
| **Admin** | Full access: manage users, courses, payments, analytics |
| **Instructor** | Create/edit courses, view enrollments, manage content |
| **Student** | Browse courses, enroll, track progress, get certificates |
| **Support** | Handle contact messages and feedback |

---

## 🔗 API Documentation

The API is documented with Swagger/OpenAPI and rendered using Scalar:

- **Development**: http://localhost:3001/docs
- **API Prefix**: `/api/v1`

---

## 📄 License

This project is unlicensed and intended for private use.

---

<p align="center">
  Built with ❤️ using modern web technologies
</p>
