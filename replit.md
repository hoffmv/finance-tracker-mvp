# Personal Finance Dashboard

## Overview

This is a full-stack personal finance management application that provides intelligent forecasting, budget tracking, and financial recommendations. The application helps users manage accounts, track income and bills, set financial goals, and visualize future cash flow through sophisticated forecasting algorithms.

The system is built as a single-page application with a React frontend communicating with an Express/Node.js backend, using PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System:**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server for fast HMR (Hot Module Replacement)
- Wouter for lightweight client-side routing
- Path aliases configured for clean imports (`@/`, `@shared/`, `@assets/`)

**UI Component Strategy:**
- shadcn/ui component library built on Radix UI primitives for accessible, headless components
- Material Design principles with Tailwind CSS implementation for consistent visual hierarchy
- Custom design system defined in `design_guidelines.md` focusing on data clarity and predictable navigation
- Responsive layout with sidebar navigation (collapsible on mobile)

**State Management:**
- TanStack Query (React Query) for server state management and caching
- Form state handled by React Hook Form with Zod validation
- Local UI state managed with React hooks

**Design System:**
- Tailwind CSS for utility-first styling with custom theme configuration
- CSS variables for theming (light/dark mode support)
- Inter font family for UI text, JetBrains Mono for monospaced data
- Spacing system based on fixed increments (2, 4, 6, 8, 12, 16)
- Material Design elevation system using box shadows

### Backend Architecture

**Runtime & Framework:**
- Node.js with Express.js for the HTTP server
- TypeScript with ESM (ES Modules) throughout
- Development mode uses `tsx` for hot reloading

**API Design:**
- RESTful API with consistent endpoint patterns (`/api/{resource}`)
- CRUD operations for all major entities (accounts, income-rules, bills, goals)
- Specialized computation endpoints for forecasting and transfer recommendations
- JSON request/response format with Zod schema validation

**Business Logic Layers:**
- `server/storage.ts`: Abstraction layer for data persistence with PostgreSQL database
  - Implements computed balance calculation from transaction ledger
  - Each account's computed balance = base balance + sum of posted/reconciled transactions
- `server/forecast.ts`: Financial forecasting engine that simulates cash flow over time
  - Uses computed balances as starting point for projections
- `server/routes.ts`: Request handlers and endpoint registration

**Computed Balance System:**
- Account balances are computed dynamically from the transaction ledger
- Calculation: `base balance + income - expense + adjustment - transfers_out + transfers_in`
- Only includes posted/reconciled transactions (excludes pending)
- Exposed via `computedBalance` field on GET /api/accounts
- Frontend displays computed balances on Dashboard, Accounts page, and Account cards
- Forecast and transfer recommendation engines use computed balances for accurate projections

**Forecasting Algorithm:**
- Date-based projection system that calculates future account balances
- Supports multiple income frequencies (weekly, biweekly, semimonthly, monthly, quarterly, annual)
- Processes recurring bills with various frequencies
- Handles account-specific features like interest rates and availability delays
- Transfer recommendation engine to optimize cash distribution across accounts

### Data Model

**Core Entities:**
- **Accounts**: Financial accounts (checking, savings, credit cards, loans, investments) with balance tracking and interest rates
- **Income Rules**: Recurring income patterns tied to specific accounts with flexible frequency definitions
- **Bills**: Recurring expenses with due dates and frequency patterns
- **Goals**: Savings targets with progress tracking
- **Transactions**: Financial transaction ledger with precise numeric amounts, types (income, expense, transfer, adjustment), statuses (pending, posted, reconciled), and support for bank sync integration

**Schema Validation:**
- Drizzle-Zod integration for generating runtime validation from database schema
- Type-safe database queries using Drizzle ORM
- Shared schema definitions between frontend and backend via `shared/schema.ts`

### Application Shell

**Layout Structure:**
- Fixed sidebar navigation (16rem width) with icon-only collapsed state (3rem)
- Main content area with max-width constraint (max-w-7xl) for readability
- Responsive header with sidebar toggle
- Toast notification system for user feedback

**Navigation Sections:**
- Dashboard: Overview of financial status
- Accounts: Account management interface
- Income: Income rule configuration
- Bills: Bill tracking and management
- Goals: Financial goal setting and tracking
- Transactions: Transaction history with create, view, and delete capabilities
- Forecast: Visual cash flow projections
- Transfers: Smart transfer recommendations

## External Dependencies

### Database
- **PostgreSQL** via Neon Database (`@neondatabase/serverless`)
- Drizzle ORM for type-safe queries and migrations
- Connection pooling and serverless-optimized client
- Database schema in `shared/schema.ts` with migration support via `drizzle-kit`

### UI Libraries
- **Radix UI**: Headless component primitives for dialogs, dropdowns, forms, tooltips, and other interactive elements
- **Recharts**: Charting library for financial data visualization in forecast views
- **Lucide React**: Icon library for consistent iconography
- **cmdk**: Command palette component for potential keyboard-driven navigation

### Form & Validation
- **React Hook Form**: Form state management with performance optimization
- **Zod**: Runtime schema validation for both client and server
- **@hookform/resolvers**: Zod integration with React Hook Form

### Styling & Theming
- **Tailwind CSS**: Utility-first CSS framework
- **class-variance-authority**: Type-safe variant composition for component styles
- **tailwind-merge** + **clsx**: Utility for merging Tailwind classes intelligently

### Date Handling
- **date-fns**: Lightweight date manipulation library for forecasting calculations and date display

### Development Tools
- **Vite plugins**: Runtime error overlay, development banner (Replit-specific)
- **TypeScript**: Type checking across the entire codebase
- **ESBuild**: Fast bundling for production builds

### Session Management
- **connect-pg-simple**: PostgreSQL-backed session store (imported but not currently active)
- Designed for future authentication implementation