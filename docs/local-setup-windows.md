# Local Setup Guide for Windows

This guide will walk you through setting up the Finance Tracker MVP on your Windows machine.

## Prerequisites

### 1. Install Node.js

**Recommended: Node.js 18 or higher**

1. Download the Windows installer from [nodejs.org](https://nodejs.org/)
   - Choose the LTS (Long Term Support) version
   - The installer includes NPM automatically

2. Run the installer:
   - Accept the license agreement
   - Use default installation path (usually `C:\Program Files\nodejs\`)
   - Check "Automatically install the necessary tools" if prompted

3. Verify installation:
   ```cmd
   node --version
   npm --version
   ```
   You should see version numbers (e.g., v18.17.0 and 9.6.7)

### 2. Install PNPM (Optional, but faster than NPM)

PNPM is a faster, more disk-efficient package manager. You can use NPM if you prefer.

```cmd
npm install -g pnpm
```

Verify:
```cmd
pnpm --version
```

## Database Setup

You have two options for the database: **Neon (Cloud PostgreSQL)** or **Local PostgreSQL**.

### Option A: Neon Database (Recommended for Beginners)

Neon provides a free PostgreSQL database in the cloud.

1. **Sign up for Neon:**
   - Go to [neon.tech](https://neon.tech)
   - Sign up with GitHub, Google, or email
   - Create a new project (name it `finance-tracker` or similar)

2. **Get your connection string:**
   - After creating the project, you'll see a connection string like:
     ```
     postgresql://username:password@ep-xyz-123.us-east-2.aws.neon.tech/neondb?sslmode=require
     ```
   - Copy this entire string

3. **Configure your .env file:**
   - In the project root, copy `.env.example` to `.env`:
     ```cmd
     copy .env.example .env
     ```
   - Open `.env` in a text editor (Notepad, VS Code, etc.)
   - Paste your Neon connection string:
     ```
     DATABASE_URL=postgresql://username:password@ep-xyz-123.us-east-2.aws.neon.tech/neondb?sslmode=require
     ```

4. **Generate a session secret:**
   - You can use any random string, or generate one:
   ```cmd
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
   - Add it to `.env`:
     ```
     SESSION_SECRET=your-generated-secret-here
     ```

### Option B: Local PostgreSQL

If you prefer to run PostgreSQL locally:

1. **Download PostgreSQL:**
   - Go to [postgresql.org/download/windows](https://www.postgresql.org/download/windows/)
   - Download and run the installer (v14 or higher recommended)

2. **During installation:**
   - Remember the password you set for the `postgres` user
   - Default port is 5432 (keep this unless you have a conflict)
   - Install pgAdmin 4 (optional, but useful for database management)

3. **Create a database:**
   - Open pgAdmin 4 or use Command Prompt:
   ```cmd
   psql -U postgres
   ```
   - Create the database:
   ```sql
   CREATE DATABASE finance_tracker;
   \q
   ```

4. **Configure .env:**
   ```
   DATABASE_URL=postgresql://postgres:your_password@localhost:5432/finance_tracker
   PGHOST=localhost
   PGPORT=5432
   PGUSER=postgres
   PGPASSWORD=your_password
   PGDATABASE=finance_tracker
   SESSION_SECRET=your-random-secret-string
   ```

## Installation Steps

1. **Clone or download the repository:**
   ```cmd
   git clone https://github.com/hoffmv/finance-tracker-mvp.git
   cd finance-tracker-mvp
   ```

2. **Install dependencies:**
   
   Using NPM:
   ```cmd
   npm install
   ```
   
   Or using PNPM:
   ```cmd
   pnpm install
   ```

3. **Set up the database schema:**
   ```cmd
   npm run db:push
   ```
   
   This creates all the necessary tables in your database. If you see a warning about data loss (on first run, there's no data to lose), confirm with `y`.

4. **Start the development server:**
   ```cmd
   npm run dev
   ```

5. **Open your browser:**
   - Navigate to `http://localhost:5000`
   - You should see the Finance Tracker dashboard!

## Using the Import Feature

The application supports importing transactions from CSV, OFX, and PDF files.

### Step 1: Prepare Your Import File

**CSV Format Example:**
Create a file (e.g., `transactions.csv`) with these columns:
```csv
Date,Description,Amount,Type
2024-01-15,Salary Deposit,3500.00,income
2024-01-16,Grocery Store,-125.50,expense
2024-01-17,Electric Bill,-89.25,expense
```

**Supported Columns:**
- `Date` - Transaction date (MM/DD/YYYY, YYYY-MM-DD, etc.)
- `Description` - What the transaction was for
- `Amount` - Positive for income, negative for expenses
- `Type` - income, expense, transfer, or adjustment (optional)

**OFX Files:**
- Export from your bank or Quicken/Microsoft Money
- Files typically end in `.ofx` or `.qfx`

**PDF Statements:**
- Text-based bank statements (not scanned images)
- The system will parse dates, amounts, and descriptions

### Step 2: Create an Account First

Before importing, you need at least one account:

1. Go to **Accounts** page
2. Click **Add Account**
3. Fill in:
   - Name (e.g., "Checking Account")
   - Type (Checking, Savings, etc.)
   - Current Balance
4. Click **Save**

### Step 3: Import Transactions

1. Go to the **Transactions** page
2. Click the **Import** button (top right)
3. Choose your file (CSV, OFX, or PDF)
4. Select the target account from the dropdown
5. The system will:
   - Parse your file
   - Show a preview of detected transactions
   - Check for duplicates (using SHA-256 hash)
6. Click **Import Transactions** to add them

**Note:** Duplicate transactions are automatically skipped based on a hash of date + description + amount + account.

### Where to Find Sample Files

Create your own CSV file using the format above, or export from:
- Your bank's online banking (look for "Export" or "Download transactions")
- Quicken, Microsoft Money, or Mint (export as OFX)
- PDF bank statements (download from your bank's website)

## Data Storage and Management

### Where is Data Stored?

**Database:**
- All data (accounts, transactions, bills, goals) is stored in PostgreSQL
- If using Neon: Data is in the cloud
- If using local PostgreSQL: Data is in your local PostgreSQL installation

**No Local Files:**
- The application doesn't use SQLite or local file storage
- Everything is in the connected PostgreSQL database

### How to View Your Data

**Using Drizzle Studio (Built-in Database GUI):**
```cmd
npm run db:studio
```
- Opens a web interface at `https://local.drizzle.studio`
- Browse tables, view records, edit data manually
- Great for debugging or viewing raw data

**Using pgAdmin 4 (if using local PostgreSQL):**
- Open pgAdmin 4
- Connect to your `finance_tracker` database
- Browse tables under: Databases → finance_tracker → Schemas → public → Tables

### How to Reset/Clear All Data

**Option 1: Clear Tables (Keep Structure):**

Using Drizzle Studio:
1. Run `npm run db:studio`
2. Select each table (transactions, accounts, bills, etc.)
3. Delete all rows

**Option 2: Recreate Database:**

For Neon:
- Go to Neon dashboard
- Delete and recreate the project
- Update DATABASE_URL in .env
- Run `npm run db:push` again

For Local PostgreSQL:
```cmd
psql -U postgres
DROP DATABASE finance_tracker;
CREATE DATABASE finance_tracker;
\q
npm run db:push
```

### Seed Data / Starting Fresh

The application doesn't include seed data by default. After clearing:

1. Create new accounts from the UI
2. Add income rules for recurring income
3. Add bills for recurring expenses
4. Import historical transactions (or add manually)

## Troubleshooting

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::5000`

**Solution:**
1. Find the process using port 5000:
   ```cmd
   netstat -ano | findstr :5000
   ```
2. Kill the process (replace PID with the number from above):
   ```cmd
   taskkill /PID <PID> /F
   ```
3. Or change the port in `server/index.ts` (find `const PORT = 5000`)

### Database Connection Errors

**Error:** `Connection terminated unexpectedly` or `ECONNREFUSED`

**For Neon:**
- Verify your DATABASE_URL is correct (copy from Neon dashboard)
- Check that `?sslmode=require` is at the end
- Ensure your internet connection is working

**For Local PostgreSQL:**
- Verify PostgreSQL is running:
  ```cmd
  services.msc
  ```
  Look for "postgresql" service and ensure it's running
- Check PGPASSWORD matches your postgres user password
- Try connecting with psql: `psql -U postgres`

### Environment Variables Not Loading

**Error:** Application can't find DATABASE_URL

**Solution:**
1. Verify `.env` file exists in the project root
2. Check file has no typos (must be exactly `.env`, not `.env.txt`)
3. Restart the dev server after editing `.env`
4. On Windows, if using PowerShell, you may need to use:
   ```powershell
   $env:DATABASE_URL="your-connection-string"
   npm run dev
   ```

### NPM Install Failures

**Error:** `EACCES` or permission errors

**Solution:**
1. Run Command Prompt as Administrator
2. Or fix NPM permissions:
   ```cmd
   npm config set prefix %APPDATA%\npm
   ```
3. Clear NPM cache:
   ```cmd
   npm cache clean --force
   npm install
   ```

### Module Not Found Errors

**Error:** `Cannot find module '@/components/...'` or similar

**Solution:**
1. Delete node_modules and reinstall:
   ```cmd
   rmdir /s /q node_modules
   npm install
   ```
2. Ensure you're in the project root directory
3. Check that `tsconfig.json` includes path mappings

### Build Errors After Git Pull

**Error:** Types mismatch or missing dependencies

**Solution:**
1. Pull latest changes
2. Reinstall dependencies:
   ```cmd
   npm install
   ```
3. Rebuild:
   ```cmd
   npm run build
   ```
4. Push schema changes:
   ```cmd
   npm run db:push
   ```

### Database Schema Out of Sync

**Error:** `relation "..." does not exist` or column errors

**Solution:**
```cmd
npm run db:push --force
```

This forces the schema to sync with your database. **Warning:** This can cause data loss if you've changed column types. Back up important data first.

### Import Feature Not Working

**CSV Issues:**
- Ensure Date column format is consistent (MM/DD/YYYY or YYYY-MM-DD)
- Amount should be numeric (negative for expenses)
- Use commas to separate columns (not semicolons or tabs)
- Save file as UTF-8 encoding

**OFX Issues:**
- Ensure file is actual OFX format (open in Notepad, should see XML-like tags)
- Some banks require specific export settings

**PDF Issues:**
- PDFs must be text-based (not scanned images)
- Try copying text from PDF - if you can't select text, it won't parse
- Consider converting to CSV manually for scanned statements

## Common Windows-Specific Notes

### Using PowerShell vs Command Prompt

Most commands work in both, but if you encounter issues:

**Command Prompt:**
```cmd
set DATABASE_URL=your-url
npm run dev
```

**PowerShell:**
```powershell
$env:DATABASE_URL="your-url"
npm run dev
```

### Firewall Warnings

Windows Defender may prompt for network access when starting the server:
- Click "Allow access" for Node.js
- This is normal and required for the web server to run

### Path Length Issues

Windows has a 260-character path limit that can cause issues:
1. Keep the project folder close to root (e.g., `C:\projects\finance-tracker-mvp`)
2. Enable long paths (Windows 10+):
   ```cmd
   reg add HKLM\SYSTEM\CurrentControlSet\Control\FileSystem /v LongPathsEnabled /t REG_DWORD /d 1 /f
   ```

## Next Steps

Once everything is running:

1. **Create your first account** - Start with your primary checking account
2. **Add income rules** - Set up recurring income (salary, etc.)
3. **Add bills** - Configure recurring expenses
4. **Import transactions** - Bring in historical data
5. **Set financial goals** - Create savings targets
6. **View forecast** - Check your 90-day cash flow projection

## Getting Help

If you encounter issues not covered here:

1. Check the main [README.md](../README.md) for general documentation
2. Open an issue on [GitHub](https://github.com/hoffmv/finance-tracker-mvp/issues)
3. Review the application logs in the terminal for specific error messages

Happy tracking! 💰
