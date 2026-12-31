# FinFlow
Personal Finance & Budget Tracker

## Application

FinFlow is a responsive personal-finance dashboard for tracking everyday income and spending. The current application is a **client-side prototype** built with React, TypeScript, and Vite. It opens with sample data so you can explore the dashboard immediately.

### Features

- **Overview:** monthly income, expenses, balance, and net savings; six-month cash-flow chart; category spending breakdown; recent activity; and budget progress.
- **Transactions:** add, edit, and delete income or expense entries with an amount, date, category, account, note, and recurring marker. Search by description or note, filter by type, category, account, or date range, and export the filtered results as CSV.
- **Accounts:** create and edit checking, savings, cash, and credit-card accounts. Balances update from the opening balance and associated transactions. Accounts can be archived and restored without removing their history.
- **Budgets:** set a monthly limit for an expense category and see spending progress, remaining amounts, and notices when a category approaches or exceeds its limit.
- **Savings goals:** create goals with a target amount and date, track progress, and add manual contributions.
- **Settings:** edit the profile and display currency, manage custom categories, switch between light and dark themes, reset sample data, and view attribution details.
- **Responsive layout:** navigation and charts adapt to smaller screens.

### Run locally

Install [Node.js 20 or newer](https://nodejs.org/), then run:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Available scripts:

| Command | Description |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and create the production build in `dist/` |
| `npm run preview` | Preview the production build locally |

### Data and prototype scope

FinFlow stores its data in the browser's local storage. Changes remain in that browser after reload; use **Settings → Reset to demo data** to restore the original sample. Currency selection changes how values are displayed; it does not convert amounts or exchange rates.

This prototype does **not** include the planned NestJS/MySQL backend, real user registration or authentication, encrypted or cloud storage, receipt uploads, or automatic recurring-transaction scheduling. The recurring marker is informational only. Do not enter real or sensitive financial information. The backend, API, and deployment material below is a project blueprint, not functionality currently included in this application.

### Attribution

Reuse and redistribution require credit to **FinFlow contributors** and a link to the original [FinFlow project](https://github.com/Ranganagth/FinFlow). For public-facing applications, show the credit in an About, Credits, or equivalent section. Modified versions must identify their changes. See [LICENSE](./LICENSE) for the complete terms.


# 💰 Full-Stack Project Blueprint: **"FinFlow" - Personal Finance & Budget Tracker**

---

## 💡 Concept Overview

**FinFlow** is a personal finance management web app where users track income and expenses across multiple accounts, set monthly budgets per category, monitor progress toward savings goals, and view spending insights through interactive dashboards - similar in spirit to Mint or YNAB, but scoped down to be buildable solo in a few weeks.

**Why this concept (not a simple habit tracker):**
- It naturally needs **relational data modeling** (users → accounts → transactions → categories → budgets) → strong "Database Design" talking point[S2]
- It requires **data aggregation and charting** (spending trends, category breakdowns) → shows you can build beyond CRUD, echoing your API performance optimization work[S4]
- It justifies **real-time-feeling UI updates** (balance updates instantly when a transaction is added) → mirrors your "real-time updates" EV charging work[S4]
- It supports a genuinely **polished, professional-looking UI** → lets your design sensibility (visible in your lab projects) shine in a context that also proves backend depth

---

## 🧩 Core Modules & Functionality

### 1. Authentication & User Profile
- Register/login with JWT access + refresh tokens
- Profile settings: name, currency preference, avatar
- Secure password reset flow

### 2. Accounts Management
- Users can add multiple accounts: Bank, Cash, Credit Card, Wallet
- Each account has a running balance, auto-updated by transactions
- Archive/delete accounts (soft delete to preserve transaction history)

### 3. Transactions
- Add income/expense transactions: amount, date, category, account, note, optional receipt image upload
- Edit/delete transactions (with balance recalculation)
- Filter/search transactions by date range, category, account, type
- **Recurring transactions** (e.g., rent, subscriptions) - auto-generate on schedule (cron job in NestJS using `@nestjs/schedule`)

### 4. Categories
- Default system categories (Food, Transport, Rent, Salary, Entertainment, etc.) + user-defined custom categories
- Category icons/colors for visual consistency across charts

### 5. Budgets
- Set monthly budget per category (e.g., ₹5,000 for "Food" in November)
- Progress bar showing spent vs. budgeted amount
- Alert/badge when a category exceeds 90% or 100% of budget

### 6. Savings Goals
- Create goals (e.g., "Emergency Fund – ₹50,000 by Dec 2025")
- Manually or automatically contribute from an account
- Progress visualization (circular progress ring)

### 7. Dashboard & Reports
- Monthly overview: total income, total expense, net savings
- Pie/donut chart: spending by category
- Line/bar chart: income vs. expense trend over last 6 months
- Top 5 spending categories this month
- Export transactions as CSV

### 8. Notifications (Stretch Goal)
- In-app or email notification when a budget threshold is crossed
- Weekly summary email (use BullMQ + Redis for scheduled jobs, matches enterprise patterns)

---

## 🏛️ Backend Architecture (NestJS)

```
server/
├── src/
│ ├── modules/
│ │ ├── auth/
│ │ │ ├── dto/
│ │ │ ├── guards/ # JwtAuthGuard, RolesGuard
│ │ │ ├── strategies/ # JwtStrategy, RefreshStrategy
│ │ │ └── auth.module.ts
│ │ ├── users/
│ │ ├── accounts/
│ │ ├── transactions/
│ │ ├── categories/
│ │ ├── budgets/
│ │ ├── goals/
│ │ └── reports/
│ ├── common/
│ │ ├── decorators/ # @CurrentUser()
│ │ ├── filters/ # GlobalExceptionFilter
│ │ ├── interceptors/ # TransformInterceptor, LoggingInterceptor
│ │ └── pipes/
│ ├── database/
│ │ ├── entities/ (or Prisma schema)
│ │ ├── migrations/
│ │ └── seeds/
│ ├── config/ # env validation (@nestjs/config + Joi)
│ └── main.ts
└── test/ # e2e tests
```

**Design principles to apply (and discuss in interviews):**
- **Modular monolith** structure - each domain (accounts, transactions, budgets) is a self-contained NestJS module, so it *could* be split into microservices later - ties directly to "Microservices Architecture" competency[S3]
- **Repository pattern** via TypeORM/Prisma repositories injected through DI
- **DTO validation** with `class-validator` on every input boundary
- **Service layer separation** - controllers stay thin, business logic (balance updates, budget calculations) lives in services

---

## 🗄️ Data Model (Core Entities)

| Entity | Key Fields | Relationships |
|---|---|---|
| **User** | id, email, passwordHash, name, currency | has many Accounts, Goals |
| **Account** | id, userId, name, type, balance, isArchived | belongs to User; has many Transactions |
| **Category** | id, userId (nullable for system defaults), name, icon, color, type (income/expense) | has many Transactions, Budgets |
| **Transaction** | id, userId, accountId, categoryId, amount, type, date, note, receiptUrl, isRecurring | belongs to Account, Category |
| **RecurringRule** | id, transactionTemplateId, frequency, nextRunDate | linked to Transaction |
| **Budget** | id, userId, categoryId, month, year, limitAmount | belongs to Category |
| **Goal** | id, userId, title, targetAmount, currentAmount, targetDate | belongs to User |

> 💡 Use **MySQL with TypeORM or Prisma** to match your resume's listed database stack[S1]. If you want to also demonstrate Cosmos DB experience (since EV Charging used it)[S1][S5], consider storing the `Transaction` audit/activity log in Cosmos DB as a secondary datastore - this gives you a legitimate reason to use *both* technologies in one project and shows polyglot persistence thinking.

---

## 🔌 Sample API Endpoint Design

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Register new user |
| `POST` | `/auth/login` | Login, returns JWT + refresh token |
| `GET` | `/accounts` | List user's accounts with balances |
| `POST` | `/accounts` | Create new account |
| `GET` | `/transactions?from=&to=&category=&account=` | Filtered transaction list (paginated) |
| `POST` | `/transactions` | Create transaction (auto-updates account balance) |
| `PATCH` | `/transactions/:id` | Edit transaction (recalculates balance) |
| `DELETE` | `/transactions/:id` | Delete transaction (reverses balance) |
| `GET` | `/categories` | List system + user categories |
| `POST` | `/budgets` | Set a monthly budget for a category |
| `GET` | `/budgets/:month/:year` | Get budget vs. actual spend for a month |
| `POST` | `/goals` | Create a savings goal |
| `PATCH` | `/goals/:id/contribute` | Add contribution to a goal |
| `GET` | `/reports/summary?month=&year=` | Income/expense/net summary |
| `GET` | `/reports/category-breakdown?month=&year=` | Spending by category (for pie chart) |
| `GET` | `/reports/trend?months=6` | Income vs expense trend data |
| `GET` | `/transactions/export` | CSV export of transactions |

Document everything with **Swagger decorators** (`@ApiTags`, `@ApiBearerAuth`, `@ApiQuery`) so `/api/docs` becomes a polished, interactive reference - directly matching your "Create detailed API documentation using Swagger/OpenAPI" experience[S2][S4].

---

## 🎨 Frontend Architecture (React + Redux)

### Tech choices (matching your resume stack exactly)[S1]
- **React.js** with functional components + hooks
- **Redux Toolkit** (modern Redux, avoids boilerplate) + **RTK Query** for API data fetching/caching - this alone is a strong talking point since RTK Query handles caching/invalidation elegantly, similar to real-time-feeling updates
- **Material UI (MUI)** for component library - matches your listed frontend tech[S1]
- **Recharts** or **Chart.js** for data visualizations
- **React Router** for navigation

### Folder structure
```
client/
├── src/
│ ├── app/
│ │ └── store.ts # Redux store config
│ ├── features/
│ │ ├── auth/
│ │ │ ├── authSlice.ts
│ │ │ └── authApi.ts # RTK Query endpoints
│ │ ├── accounts/
│ │ ├── transactions/
│ │ ├── budgets/
│ │ ├── goals/
│ │ └── reports/
│ ├── components/
│ │ ├── layout/ # Sidebar, TopBar, DashboardLayout
│ │ ├── charts/ # SpendingPieChart, TrendLineChart
│ │ └── common/ # Modal, Button, Loader
│ ├── pages/
│ │ ├── Dashboard.tsx
│ │ ├── Transactions.tsx
│ │ ├── Budgets.tsx
│ │ ├── Goals.tsx
│ │ └── Login.tsx / Register.tsx
│ ├── hooks/
│ ├── utils/
│ └── theme/ # MUI theme config (light/dark)
```

---

## 🖥️ Look & Feel (UI/UX Design Direction)

Think **clean fintech dashboard aesthetic** - similar to Mint, YNAB, or a modern SaaS admin panel. Given the polish visible in your existing lab projects (neumorphism calculator, glowing login pages), lean into that same attention to detail here.

### Color Palette
- **Primary**: Deep navy/indigo (`#1E2A3A` or similar) for sidebar/header - conveys trust, financial seriousness
- **Accent/Income**: Green (`#22C55E`)
- **Accent/Expense**: Red/coral (`#EF4444`)
- **Background**: Soft off-white (light mode) / dark charcoal (`#121826`, dark mode)
- **Cards**: Rounded corners (12-16px radius), subtle shadow, generous padding

### Layout
- **Left sidebar navigation**: Dashboard, Transactions, Budgets, Goals, Settings - with icons (Material icons or Lucide)
- **Top bar**: Account selector dropdown, dark/light mode toggle, user avatar menu
- **Dashboard page**:
  - Top row: 3-4 summary cards (Total Balance, Income This Month, Expenses This Month, Net Savings) with up/down trend arrows
  - Middle: Donut chart (spending by category) + Line chart (6-month income vs expense trend) side by side
  - Bottom: Recent transactions list (last 5-10) with quick "Add Transaction" floating action button
- **Transactions page**: Data table with filters (date range picker, category dropdown, account dropdown), inline edit/delete, pagination
- **Budgets page**: Grid of category cards, each showing a horizontal progress bar (green → yellow → red as it approaches limit)
- **Goals page**: Grid of goal cards with circular progress rings and a "Contribute" button opening a modal

### Micro-interactions (this is where your lab project skills directly transfer)
- Smooth transitions when switching between light/dark mode
- Animated number count-up for balance figures on dashboard load
- Toast notifications (success/error) for every action - using a library like `react-hot-toast`
- Skeleton loaders while data fetches (shows attention to perceived performance)

### Mobile responsiveness
- Sidebar collapses into a bottom nav bar or hamburger drawer on mobile
- Charts resize/stack vertically on smaller screens

---

## 🔒 Security & Auth Implementation

1. **JWT access token (15 min) + refresh token (7 days, httpOnly cookie or secure storage)**
2. **Auth guard + interceptor on frontend**: Axios/RTK Query base query automatically attaches token and handles 401 → refresh → retry flow
3. **Protected routes in React Router** - redirect to `/login` if unauthenticated
4. **Input validation** both client-side (form validation) and server-side (`class-validator` DTOs) - defense in depth
5. **Rate limiting** on auth endpoints via `@nestjs/throttler`[S2]

> Note: Since this is a single-user-per-account app (not multi-role like the inventory project), RBAC here can be simpler - but you can still add an **"Admin" vs "User"** distinction if you want to build an admin panel for managing system-default categories, which gives you another legitimate RBAC demonstration.

---

## 🧪 Testing Strategy

| Layer | Tool | What to Test |
|---|---|---|
| Backend unit tests | Jest | Service logic: balance calculation, budget threshold checks, recurring transaction generation |
| Backend integration tests | Jest + Supertest | Full request/response cycle against test DB |
| Frontend component tests | React Testing Library | Form validation, chart rendering with mock data, slice reducers |
| E2E (stretch) | Cypress or Playwright | Full user flow: register → add account → add transaction → view updated dashboard |

Aim for the same **80%+ coverage** benchmark you achieved at Tata Elxsi[S4] - add a coverage badge to your README for visible proof.

---

## ☁️ Deployment Plan

| Component | Platform | Notes |
|---|---|---|
| **Frontend (React)** | **Vercel** or **Netlify** | Auto-deploy on push to `main`, free tier is plenty |
| **Backend (NestJS)** | **Azure App Service** | Matches your professional Azure experience[S1][S4] |
| **Database** | **Azure Database for MySQL** (flexible server, burstable tier) | Consistent with resume[S1] |
| **File storage (receipts)** | **Azure Blob Storage** | Direct resume skill match[S1] |
| **Secondary store (activity log)** | **Azure Cosmos DB** (optional) | Demonstrates NoSQL experience alongside SQL[S1] |
| **CI/CD** | **GitHub Actions** | Separate workflows for frontend and backend; backend deploys via Azure Web App deploy action |

Set up **environment-based config** (`.env.development`, `.env.production`) and use `@nestjs/config` with Joi schema validation on the backend - a small detail that signals production-readiness.

---
