# Finance Tracker MVP

A comprehensive personal finance management application that helps you track accounts, income, bills, and forecast future cash flow. Features intelligent forecasting algorithms, smart transfer recommendations, and support for importing transactions from CSV, OFX, and PDF bank statements with automatic deduplication.

## Features

- **Account Management** - Track multiple account types (checking, savings, credit cards, loans, investments) with computed balances based on transaction ledger
- **Transactions** - Complete transaction history with advanced filtering (by account, date range, type, status, amount), pagination, and URL-based deep-linking
- **Computed Balances** - Real-time balance calculation from transaction ledger (base balance + income - expenses + adjustments)
- **Income Rules Engine** - Configure recurring income patterns with flexible frequencies (weekly, biweekly, semimonthly, monthly, quarterly, annual)
- **Bill Tracking** - Manage recurring bills and debts with due date tracking
- **Financial Goals** - Set and track progress toward savings goals
- **90-Day Forecast** - Visual cash flow projections with date-based simulation accounting for income rules, bills, and account features
- **Smart Transfer Recommendations** - Automated suggestions for optimizing cash distribution across accounts
- **Transaction Import System** - Import from CSV, OFX, and PDF formats with SHA-256 deduplication to prevent duplicates
- **Material Design UI** - Clean, responsive interface with dark mode support

## Tech Stack

**Frontend:**
- React 18 with TypeScript
- Wouter (lightweight routing)
- TanStack Query (React Query v5) for server state management
- shadcn/ui components (Radix UI primitives)
- Tailwind CSS with Material Design principles
- Recharts for data visualization
- React Hook Form + Zod for form validation

**Backend:**
- Node.js with Express.js
- TypeScript with ESM modules
- Drizzle ORM for type-safe database queries
- PostgreSQL via Neon Database (@neondatabase/serverless)
- File upload support (Multer)
- PDF parsing (pdf-parse)
- OFX parsing (ofx-data-extractor)
- CSV parsing (papaparse)

**Development:**
- Vite for fast HMR and bundling
- TSX for hot reloading in development
- Drizzle Kit for schema migrations

## Quick Start

> **📘 Windows Users:** See the detailed [Windows Setup Guide](docs/local-setup-windows.md) for step-by-step instructions including Node.js installation, database setup, troubleshooting, and more.

### Prerequisites

- Node.js 18+ 
- PostgreSQL database (local or Neon)

### Environment Variables

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Configure your environment variables in `.env`:
   ```
   DATABASE_URL=postgresql://user:password@host:5432/finance_tracker
   SESSION_SECRET=your-secret-session-key-change-this-in-production
   ```

   **Database URL:** Get a free PostgreSQL database from [Neon](https://neon.tech) or use a local PostgreSQL instance.
   
   **Session Secret:** Generate a secure random string:
   ```bash
   openssl rand -base64 32
   ```

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Push the database schema:
   ```bash
   npm run db:push
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser to `http://localhost:5000`

## Database Schema

The application uses Drizzle ORM with PostgreSQL. The schema includes:

- **accounts** - Financial accounts with balance tracking
- **transactions** - Transaction ledger with type, status, and SHA-256 hashing for deduplication
- **incomeRules** - Recurring income patterns
- **bills** - Recurring expenses
- **goals** - Savings targets

Run `npm run db:push` to sync schema changes to your database. If you encounter data-loss warnings, use `npm run db:push --force`.

## Transaction Import System

The application supports importing transactions from multiple formats with automatic duplicate detection.

### Supported Formats

1. **CSV** - Standard bank CSV exports
2. **OFX** - Open Financial Exchange format (common in Quicken, Money)
3. **PDF** - Bank statement PDFs (text-based, parsed for transaction data)

### How to Import

1. Navigate to the **Transactions** page
2. Click the **Import** button
3. Upload your file (CSV, OFX, or PDF)
4. Select the target account
5. Review detected transactions
6. Click **Import** to add transactions to your ledger

### Deduplication

The system uses SHA-256 hashing to prevent duplicate imports:
- Hash calculated from: date + description + amount + account
- Existing hashes are checked before import
- Duplicate transactions are automatically skipped

### CSV Format

Expected columns (case-insensitive, order doesn't matter):
- **Date** - Transaction date (various formats supported: YYYY-MM-DD, MM/DD/YYYY, etc.)
- **Description** - Transaction description
- **Amount** - Transaction amount (positive for income, negative for expenses)
- **Type** (optional) - income, expense, transfer, adjustment

Example CSV:
```csv
Date,Description,Amount,Type
2024-01-15,Salary Deposit,3500.00,income
2024-01-16,Grocery Store,-125.50,expense
2024-01-17,Electric Bill,-89.25,expense
```

### OFX Format

Standard OFX files exported from banks and financial institutions are supported. The parser extracts:
- Transaction date
- Description/memo
- Amount (automatically determines type)
- Transaction ID (if available)

### PDF Format

Text-based PDF bank statements are parsed for transaction data. The system looks for:
- Date patterns (MM/DD/YYYY, YYYY-MM-DD, etc.)
- Amount patterns (with currency symbols and decimals)
- Description text between date and amount

**Note:** Image-based PDFs or scanned statements require OCR and are not currently supported.

## Project Structure

```
finance-tracker-mvp/
├── client/              # React frontend
│   └── src/
│       ├── components/  # Reusable UI components
│       ├── lib/         # Utilities and query client
│       ├── pages/       # Page components (Dashboard, Accounts, Transactions, etc.)
│       └── App.tsx      # Main app with routing
├── server/              # Express backend
│   ├── routes.ts        # API endpoints
│   ├── storage.ts       # Database abstraction layer
│   ├── forecast.ts      # Forecasting algorithms
│   ├── parsers.ts       # CSV/OFX/PDF import parsers
│   └── index.ts         # Server entry point
├── shared/              # Shared types and schemas
│   └── schema.ts        # Drizzle schema + Zod validation
└── package.json         # Dependencies and scripts
```

## Available Scripts

- `npm run dev` - Start development server (frontend + backend)
- `npm run build` - Build for production
- `npm run db:push` - Push schema changes to database
- `npm run db:studio` - Open Drizzle Studio (database GUI)

## Features in Detail

### Computed Balances

Account balances are computed dynamically from the transaction ledger:

```
Computed Balance = Base Balance + Σ(Posted/Reconciled Transactions)
```

- Only includes posted and reconciled transactions (excludes pending)
- Calculation: base + income - expenses + adjustments - transfers_out + transfers_in
- Displayed on Dashboard, Accounts page, and used in forecasting

### Forecasting Algorithm

The 90-day forecast simulates future cash flow:

1. Starts with current computed balances
2. Processes recurring income based on frequency rules
3. Deducts scheduled bills
4. Applies account-specific features (interest rates, availability delays)
5. Generates daily balance projections

### Smart Transfer Recommendations

Analyzes account balances and suggests optimal transfers to:
- Maintain minimum balances
- Maximize interest earnings
- Avoid overdrafts

### Advanced Transaction Filtering

Filter transactions by:
- **Accounts** - Multi-select (includes both source and destination for transfers)
- **Date Range** - From/To dates
- **Type** - Income, Expense, Transfer, Adjustment
- **Status** - Pending, Posted, Reconciled
- **Amount Range** - Min/Max filters
- **Search** - Case-insensitive description search

All filters work together (AND logic) and are synced to the URL for shareable deep-links.

## License

MIT

## Contributing

This is an MVP project. Contributions, issues, and feature requests are welcome!
