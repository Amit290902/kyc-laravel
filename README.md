# Unified Trading Application (Laravel 12 + Blade + Vite + moneyVia Admin)

A single, unified Laravel 12 application integrating both the high-converting SEBI-compliant **Worth Market Research Public Website** and the **moneyVia Admin Panel** backed by MySQL `trading_laravel`.

```text
ONE LARAVEL PROJECT
C:\wamp64\www\trading-website-laravel

├── Public Website (Blade + Vanilla JS + CSS System)
│   ├── Home, About, Trader Services, Investor Services
│   ├── Pricing, Payments, Research, Contact, Client Login
│   ├── SEBI KYC Form, MITC, Regulatory Disclosures & 404
│   └── SiteDataService (Dynamic DB lookups with fallback)
├── User & Client Portal
├── Admin Panel (moneyVia SPA at secret 8-digit route)
├── Database & Models (17 architecture tables + dynamic site models)
└── REST API (`api/admin/*`)
```

---

## 1. Public Website Overview

The public website was migrated from a standalone Next.js frontend into native Laravel 12 Blade components and assets, eliminating the need for a separate Node.js server in production.

### Public Routes (`routes/web.php`)

| Route | Name | Description |
| --- | --- | --- |
| `/` | `home` | Landing page with 3D hero, market stats, services, and live signals |
| `/about` | `about` | Corporate overview, leadership, philosophy, and SEBI credential cards |
| `/services/for-trader` | `services.money` | Dedicated trading packages (Index, Options, Futures, Intraday) |
| `/services/for-investor` | `services.express` | Long-term wealth generation & institutional equity research |
| `/pricing` | `pricing` | Interactive pricing matrix with Monthly/Quarterly/Annual toggles |
| `/payments` | `payments` | UPI QR scanner, bank NEFT/RTGS accounts, and payment verification |
| `/research` | `research` | Macro reports, daily market morning briefs, and technical breakdowns |
| `/contact` | `contact` | Support inquiry form, compliance officer details, and office locations |
| `POST /contact` | `contact.submit` | Asynchronous & standard submission to `contact_inquiries` |
| `/client-login` | `login` | Client Portal authentication with 4-digit OTP inputs |
| `POST /client-login/send-otp` | `client.send-otp` | Generate & cache secure 4-digit client login OTP |
| `POST /client-login/verify-otp` | `client.verify-otp` | Verify OTP code & establish client web session |
| `POST /client-logout` | `client.logout` | Terminate client web session |
| `/client/dashboard` | `client.dashboard` | Authenticated Client Portal (KYC status, advisory access) |
| `/kyc` | `kyc` | SEBI-compliant 4-step client onboarding & document upload preview |
| `POST /kyc` | `kyc.submit` | Asynchronous & standard submission to `kyc_profiles` |
| `/mitc` | `mitc` | Most Important Terms & Conditions compliance document |
| `/regulatory` | `regulatory` | Disclosures, Investor Charter, Complaints & Grievance Redressal |
| `/*` (Fallback) | `errors.404` | Branded 404 error page with navigation shortcuts |

### Dynamic Data Architecture (`SiteDataService`)

The public controllers utilize `App\Services\SiteDataService` to query Laravel models when available, gracefully falling back to static defaults:
- `App\Models\Service`: Queries active services by category (`trader`, `investor`) with pricing packages and feature lists.
- `App\Models\AboutSection`: Fetches corporate history, milestones, and mission statements.
- `App\Models\LegalPage`: Dynamic compliance documents (MITC, Privacy Policy, Terms).
- `App\Models\ContactInquiry`: Stores contact form submissions.
- `App\Models\KycProfile`: Stores customer onboarding applications and document references.

---

## 2. Admin Panel Features

1. **8-Digit Secret Access Route**:
   - The admin panel is strictly restricted behind an 8-digit numerical route code (e.g., `/88392014` or `/admin/88392014`).
   - Configurable in `.env` via `ADMIN_ROUTE_CODE=88392014`.
   - Accessing standard paths like `/admin`, `/login`, or `/admin/dashboard` returns a 404 (Not Found).

2. **2-Step 4-Digit OTP Login**:
   - Step 1: Input Administrator email and password.
   - Step 2: System generates a secure 4-digit OTP (cached for 10 minutes and sent to email).
   - In development/testing mode: The OTP is pre-filled for rapid inspection.

3. **moneyVia Responsive Dashboard**:
   - Dark navy sidebar (`#192233`) and crisp light body (`#f8fafc`).
   - Radial gauges, revenue trendline charts, multi-ring donut breakdown, and activity timeline.
   - User CRUD: search, status filter, pagination, details modal, and profile photo upload.

4. **Static Single Page Application Delivery**:
   - Next.js exports static assets into Laravel's `public/admin-app/`.
   - Laravel serves the admin dashboard directly from the 8-digit secret route.

---

## 3. Local Development & Setup

Requires PHP 8.2+, Composer, MySQL, and Node.js 20+.

```powershell
# 1. Install PHP dependencies
composer install

# 2. Configure environment
Copy-Item .env.example .env
php artisan key:generate

# 3. Migrate database
php artisan migrate

# 4. Build frontend assets (Vite)
npm install
npm run build

# 5. Seed administrator (if not present)
php artisan admin:create admin@example.com

# 6. Run local server
php artisan serve --host=127.0.0.1 --port=8000
```

### URLs
- **Public Website**: [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Admin Dashboard**: [http://127.0.0.1:8000/88392014](http://127.0.0.1:8000/88392014)

---

### Admin API Endpoints (`/api/admin/*`, protected by `auth:admin`)

- `/users`: Administrator user CRUD & image streaming
- `/kyc-profiles`: Client KYC verification status & document review
- `/services` & `/service-categories`: Advisory packages, pricing & categories
- `/about-sections`: Corporate philosophy, mission & milestones
- `/locations`: Office locations, contact information & coordinates
- `/projects`: Corporate projects & achievements
- `/contact-inquiries`: Website inquiry management & status tracking (`new`, `contacted`, `resolved`, `spam`)
- `/legal-pages`: Regulatory compliance documents & version management

---

## 4. Testing & Verification

Run the full PHPUnit test suite covering public pages, client auth, dynamic services, and admin security gates:

```powershell
php artisan test
```

All 53 tests across all architectural layers pass 100% (458 assertions).
