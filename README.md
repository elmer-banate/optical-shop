# PreSight Optical Clinic

A local web application for managing an optical clinic: patients, Eye examinations, inventory, sales, payments, appointments, expenses, and reports.

The app runs on your computer using Next.js and a SQLite database. No hosting service or separate database server is required. Package installation requires internet access; core clinic workflows do not depend on an external service.

## Contents

- [Local setup](#local-setup)
- [User guide](#user-guide)
- [Data and backups](#data-and-backups)
- [Troubleshooting](#troubleshooting)
- [Developer reference](#developer-reference)
- [Current limitations](#current-limitations)

## Local setup

### Requirements

- A maintained Node.js LTS release compatible with Next.js 15, such as Node.js 22.
- npm, included with Node.js.
- A modern web browser.

Run commands in the project root, the folder containing `package.json`.

### First-time setup on a new database

1. Install the locked dependencies:

   ```bash
   npm ci
   ```

2. Create a `.env` file in the project root if one does not already exist. Generate a random session secret:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Set the generated value in `.env`:

   ```dotenv
   SESSION_SECRET=replace_with_the_generated_random_value
   ```

   Keep this value private and stable between restarts. Changing it invalidates existing sessions. The database path is defined in `prisma/schema.prisma`; this app does not require a `DATABASE_URL` variable.

3. Generate the database client and apply the existing migrations:

   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```

4. Seed the database **once**:

   ```bash
   npm run seed
   ```

   The seed creates:
   - Main Branch and Second Branch.
   - An administrator and a staff account.
   - Seven sample products/services.
   - Ten units of each non-service product at each branch.

   It does not create patients, examinations, sales, appointments, or expenses.

   **Do not seed an already-seeded database.** The seed uses `create`, not `upsert`. Repeating it may create extra branches before failing on a duplicate email or SKU. It is not wrapped in one transaction, so a failed seed may leave partial data. Do not reset a database containing real records to resolve this.

5. Start the app, bound to this computer only:

   ```bash
   npm run dev -- --hostname 127.0.0.1
   ```

6. Open http://localhost:3000 and log in.

If this project already has a populated `prisma/dev.db`, back it up before migrations and skip seeding.

### Default local accounts

| Role | Email | Password | Assigned branch |
| --- | --- | --- | --- |
| Admin | `admin@optical.local` | `admin123` | Main Branch |
| Staff | `staff@optical.local` | `staff123` | Second Branch |

These are sample credentials from `prisma/seed.ts`. There is no registration, user-management, or password-change screen. Do not expose the app to untrusted users with these accounts.

### Everyday startup and shutdown

```bash
npm run dev -- --hostname 127.0.0.1
```

Keep the terminal open while using the app. Stop it with **Ctrl+C**. Restarting does not clear the database; there is no need to seed again.

For a built version running on the same computer:

```bash
npm run build
npm run start -- --hostname 127.0.0.1
```

Rebuild after changing code before using `npm run start` again. Avoid running a build and the development server simultaneously in the same project directory, as they share `.next` output.

## User guide

### Navigation, login, and branches

After login, the home page is the dashboard. The sidebar highlights the selected section and keeps it highlighted on nested pages such as patient details or a new sale.

- Administrators can choose a branch in the sidebar and click **Go**.
- Staff use their assigned branch for branch-scoped lists and new records.
- Patient records and product definitions are shared across branches.
- Stock quantities are tracked separately for each branch.
- Use **Sign out** when finished, especially on a shared computer.

The branch selector is a working-context feature, not a guarantee of strict data isolation. See the limitations below.

### Dashboard

The dashboard shows the current branch's sales today, scheduled appointments today, outstanding balances, and low stock. The patient count is shared across branches.

Sales totals exclude voided sales and represent billed amounts, not necessarily money collected. Low stock means an active product's quantity is at or below its reorder threshold. An empty dashboard is normal before recording activity.

### Patients

1. Open **Patients** and choose **+ New patient**.
2. Enter the patient's details, case history, and medical history, then save. Age is calculated from the birth date; existing notes are kept separately.
3. Search existing patients by first name, last name, or phone.
4. Open a patient to update details or review examinations, purchases, and appointments.
5. Use the patient's **+ New clinical record**, **+ Appointment**, or **+ Sale** shortcut to start a linked record.
6. The **Clinical records** section displays every saved visit in the current branch, newest first, directly on the patient page. Each visit shows its history, examiner, full clinical measurements, prescriptions, diagnosis, treatment, remarks, and next-visit date. Use **Open / edit**, **Print record**, or **Print Rx** for that visit. Choose **+ New clinical record** to record another visit. These are visit records, not fields in the personal-details form.

**Deletion warning:** The patient page has a **Delete patient (and records)** action. Related examinations, appointments, and appointment reminders cascade-delete. Existing sales remain, but their patient link is cleared by the database. Back up first and do not use this action casually. The current UI does not explain deletion failures.

### Clinical records, examinations, and prescriptions

Open **Clinical Records** in the sidebar for a searchable, dated table of the current branch's visits. Choose **+ New clinical record**, search/select a patient, and enter the findings. You can also start directly from a patient's profile. Use **Open / edit** to review or update a saved visit, or **Print** for its full clinical record.

1. Open a patient and select **+ New clinical record**, or select the patient through the Clinical Records section.
2. Enter the date, examiner, complaint, and visit-specific case and medical history. New visits prefill history from the general patient profile for review; it remains editable and is saved independently with the visit.
3. Record unaided VA, pinhole VA, and cover-test findings for OD (right Eye) and OS (left Eye).
4. Enter refraction and final eyeglass prescription separately, with SPH, CYL, AXIS, ADD, and VA for each Eye.
5. Enter PD, prism/base direction, tint, and lens type as needed.
6. Enter contact-lens prescriptions and VA for OD/OS, plus base curve, diameter, **Type (CL prescription)**, and **Type of CL** as separate entries matching the paper form.
7. Record IOP, phoria testing, NPA, NPC, color vision, diagnosis, advice/treatment, remarks, and an optional next-visit date. NRA remains available as an additional test; it is separate from NPA.
8. Choose **Create clinical record**. Each visit stores its own history and measurements. Use **Save clinical record** when editing an existing visit.
9. **Print Rx** prints the eyeglass prescription; **Print clinical record** includes the history saved for that visit and all clinical sections. Later profile-history changes do not alter saved visit history. Older records with no history snapshot display **Not captured for this visit** until verified values are entered; the migration does not invent historical values. Demographics such as address still come from the current patient profile. You can select a PDF destination in the browser print dialog if your operating system provides one.

Clinical records are stored in the existing `Examination` table, linked to `Patient` by `patientId`. No duplicate clinical-record table is created. The list, detail/edit, print pages, and patient clinical summary use the current branch. Administrators can switch branches to access that branch's records.

Creating a new examination with a next-visit date automatically creates a follow-up appointment. Editing an existing examination's date does not synchronize that appointment; manage existing appointments on the Appointments page.

### Inventory

1. Open **Inventory** and create a product.
2. Enter a unique SKU, name, category, brand, cost, selling price, and reorder threshold.
3. For a non-service product, enter the initial quantity. It is assigned to the current branch; other existing branches start at zero.
4. Open a product to edit its details, view quantities by branch, or review recent movements.
5. To adjust the current branch's stock, enter a signed quantity and reason, then click **Apply**:
   - Positive numbers add stock, such as restocking.
   - Negative numbers remove stock, such as damage or count corrections.

Supported categories are FRAME, LENS, CONTACT, SOLUTION, ACCESSORY, and SERVICE. Service sales do not consume stock. Product edits affect the shared catalog, not just the selected branch. The active setting controls whether a product is offered for new sales.

Check negative adjustments carefully: the current adjustment action can produce a negative stock balance.

#### Product photos

Open a product from Inventory, choose a file in **Product photo**, then click **Upload photo**. You can preview the selected file before uploading. Use **Replace photo** to change an existing picture. For a new product, save its details first; the resulting detail page includes the uploader.

Photos support JPEG, PNG, and WebP up to 2 MB. They are stored locally under `uploads/products/`, separate from the database, and displayed as thumbnails in the inventory list. Uploads require a signed-in account; photos are shared with the product across branches. Back up the `uploads` folder along with the database. Replacing a photo overwrites the previous image; there is no image history.

### Sales and payments

1. Open **Sales** and start a new sale, or use a patient's **+ Sale** shortcut.
2. Search for products and click them to add to the cart.
3. Adjust quantities with the plus/minus buttons.
4. Choose a patient or leave **Walk-in** selected.
5. Enter an optional fixed peso discount, not a percentage.
6. Choose CASH, GCASH, CARD, or BANK.
7. Set **Amount paid now**:
   - Blank means full payment.
   - A lower amount records a down payment.
   - Zero leaves the full amount outstanding.
8. Choose **Complete sale** to save and open the receipt.

Completing a sale reduces non-service inventory at the current branch. Insufficient stock causes the transaction to fail rather than saving a partial sale.

Sale statuses:

| Status | Meaning |
| --- | --- |
| OPEN | The sale has an outstanding balance. |
| PAID | The total has been fully paid. |
| VOID | The sale was voided and is excluded from sales/finance calculations. |

For an OPEN sale, open its receipt, enter an amount and method under **Add payment**, and click **Pay**. Payments are capped at the remaining balance. Use the receipt's print button to print it.

**Void warning:** **Void sale (restores stock)** marks the sale VOID and restores non-service stock. It does not send a refund, reverse an external payment, or delete the stored payment history. These payment methods are labels for manual recordkeeping; there is no payment-gateway integration.

### Appointments and follow-ups

1. Open **Appointments**.
2. Select an existing patient, date/time, and type: EXAM, FOLLOWUP, PICKUP, or ADJUSTMENT.
3. Add notes and click **Schedule**.
4. Use **Show all** to include older appointments. The default view includes appointments from approximately the previous 24 hours onward.
5. For a scheduled appointment, mark it DONE, NOSHOW, or CANCELLED as appropriate.

The overdue section lists examinations with a past next-visit date when the patient has no future appointment matching the implemented query.

**Remind is a simulation:** It writes SMS/email content to the server terminal and records reminder rows for available contact channels. It does not send a real message. The reminder count is not evidence of delivery. There is no automatic reminder scheduler.

### Finance

Use the date filters to review the selected branch; the default is the current month through today.

| Figure | Calculation |
| --- | --- |
| Sales (billed) | Non-void sale totals for sales created in the selected period. |
| Cash collected | Payments received in the selected period for non-void sales, across all payment methods. |
| Cost of goods | Quantity multiplied by the cost captured on each sale item in the period. |
| Expenses | Recorded expenses dated within the period. |
| Net profit | Billed sales minus cost of goods minus expenses. |
| Outstanding balances | All OPEN balances for the branch, regardless of date filter. |

Add an expense using its date, category, note, and amount. Categories include Rent, Utilities, Salaries, Supplies, Supplier payment, Marketing, and Other. The delete control removes an expense immediately; use it with care.

These summaries are simple operational figures, not a complete accounting system. Avoid double-counting stock costs as both cost of goods and expenses when interpreting profit.

### Reports

**Reports** displays the selected branch's last 30 days of non-void sales:

- Daily billed sales in Philippine pesos.
- The top eight products by quantity sold, not by revenue.

## Data and backups

The database is `prisma/dev.db`, resolved relative to `prisma/schema.prisma`. It contains accounts, patient health/contact information, stock, and financial records.

- Stop all running instances of the app and database tools before copying the database.
- Copy `prisma/dev.db` to a dated, access-controlled backup location. If SQLite journal or WAL sidecar files remain, use SQLite's backup facility rather than copying a potentially incomplete database snapshot.
- Back up before database migrations or manual data changes.
- Keep `.env` private. Preserve it securely if you want existing sessions to remain usable after restoring the database.
- To restore, stop the app, preserve a copy of the current database, replace it with the compatible backup, and restart. Restoring replaces records added after that backup.
- Copying the source code alone does not back up clinic records unless the database is copied too.

**Do not use `npm run db:reset` as a startup or repair step.** It runs `prisma migrate reset --force`, which erases the configured database and reapplies migrations; Prisma can also run the seed afterward.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| Invalid email/password | Use the seeded credentials only if the seed has been run. Check the email spelling and account's actual password. |
| Login does not stay signed in | Ensure `.env` defines a stable `SESSION_SECRET`, then restart and log in again. |
| Default Next.js starter screen | The dashboard belongs at `app/(app)/page.tsx`. Do not add a second `app/page.tsx`; route groups do not add a URL segment. Restart the server after correcting stale routing. |
| Tables do not exist | Back up existing data, run `npx prisma generate` and `npx prisma migrate deploy`, then restart. |
| Unique email/SKU error during seed | The seed may already have run or partially completed. Inspect the existing data; do not reset real records or repeatedly rerun the seed. |
| Dashboard has zero totals | The seed does not add sales, patients, or appointments. Also check the selected branch. |
| Insufficient stock | Check quantities at the selected branch and restock or reduce the requested quantity. |
| Port 3000 is occupied | Stop the other server, or use `npm run dev -- --hostname 127.0.0.1 --port 3001` and open the port shown in the terminal. |
| Reminder never arrives | Real SMS and email delivery are not implemented. Look in the server terminal for simulated messages. |
| Some records differ between accounts | Admin and staff default to different branches. Patients and catalog definitions are shared, while many lists are branch-scoped. |

## Developer reference

### Stack and architecture

- Next.js 15 App Router and React 19, written in TypeScript.
- Tailwind CSS 4 plus custom styles in `app/globals.css`.
- Prisma 6 with SQLite.
- bcryptjs for password hashing; jose for signed JWT sessions.
- Recharts for report charts.

Most pages are async Server Components that query Prisma directly. Mutations are colocated Server Actions using FormData and redirects. Client Components handle interactive concerns such as the point-of-sale cart, navigation state, charts, and printing. There is no separate REST API layer for business mutations. An authenticated GET route at `/api/product-images/[id]` serves locally stored product photos.

### Project map

```text
app/
  layout.tsx                 Root document and global styling
  globals.css                Tailwind import and shared styles
  login/page.tsx             Login form and login Server Action
  (app)/
    layout.tsx               Authenticated sidebar and branch selection
    page.tsx                 Dashboard at /
    patients/                Patient list, creation, and detail/edit pages
    exams/                   Examination creation, editing, and print view
    inventory/               Product catalog and stock adjustments
    sales/                   Sales list, point of sale, receipt and payments
    appointments/            Scheduling, status changes and mock reminders
    finance/                 Financial summaries and expense actions
    reports/                 Last-30-day charts
components/                  Forms and interactive UI components
lib/
  auth.ts                    Sessions, user guards and branch context
  db.ts                      Shared Prisma client
  fmt.ts                     Currency/date formatting helpers
  notify.ts                  Mock SMS/email providers
middleware.ts                Session-token check and login redirect
prisma/
  schema.prisma              Database schema and SQLite file configuration
  migrations/                Versioned database migrations
  seed.ts                    Non-idempotent sample-data seed
  dev.db                     Local runtime data
```

`(app)` is a route group, not a URL segment. Keep only one page mapped to `/`.

### Routes

| Route | Purpose |
| --- | --- |
| `/login` | Sign in. |
| `/` | Dashboard. |
| `/patients`, `/patients/new`, `/patients/[id]` | Patient search, creation and profile/editing. |
| `/exams` | Searchable clinical records table; optional `q` and `patient` filters. |
| `/exams/new` | Select a patient for a new clinical record. |
| `/exams/new?patient=<id>` | Enter a patient's new clinical record, including editable visit history. |
| `/exams/[id]` | Review/edit a clinical record in the current branch. |
| `/exams/[id]?print=record` | Printable clinical record with visit-specific history. |
| `/exams/[id]?print=1` | Printable prescription. |
| `/inventory`, `/inventory/new`, `/inventory/[id]` | Product list, creation, editing and stock movements. |
| `/sales`, `/sales/new`, `/sales/[id]` | Sales list, checkout and receipt/payments. |
| `/appointments` | Scheduling, follow-ups and reminder actions. |
| `/finance` | Financial summaries and expenses. |
| `/reports` | Sales charts. |

Patient shortcuts can preselect the patient with a `patient` query parameter. Finance uses `from` and `to` dates; the patient list uses `q` for search; appointments uses `all` to show older entries.

### Data model

| Model | Responsibility |
| --- | --- |
| Branch | Clinic location and related operational records. |
| User | Unique email, bcrypt password hash, role and assigned branch. |
| Patient | Shared demographics, contact details and linked clinical/transaction records. |
| Examination | Patient prescription/clinical fields, branch and follow-up date. |
| Product | Shared SKU, category, brand, cost, selling price and active/reorder settings. |
| Stock | Quantity for a unique product/branch pair. |
| StockMovement | Signed quantity change, branch, reason and timestamp. |
| Sale | Receipt number, branch, optional patient, totals, paid amount and status. |
| SaleItem | Quantity plus the unit price and cost captured at sale time. |
| Payment | A sale's payment amount, method and timestamp. |
| Expense | Branch expense with date, category, note and amount. |
| Appointment | Patient, branch, appointment time, type and status. |
| Reminder | Logged reminder channel, content and timestamp. |

Role, category, method and status fields are strings rather than database enums. Monetary values currently use Float. Clinical measurement fields are strings, not validated numeric prescription types.

### Authentication and authorization

- Login trims/lowercases email and compares a bcrypt password hash.
- Sessions are HS256 JWTs containing `uid`, signed using `SESSION_SECRET`.
- The `session` cookie is HttpOnly, SameSite=Lax, has path `/`, and expires after seven days. It is not currently marked Secure.
- Middleware checks the token and redirects unauthenticated requests to `/login`; login, Next.js assets and the favicon are excluded.
- The authenticated layout calls `requireUser()` to load the database user.
- `currentBranchId()` uses a staff user's assigned branch. Admins can select an existing branch through the `branch` cookie.
- `requireAdmin()` exists, but the current feature actions do not consistently use role-based or record-level authorization checks.

Do not treat sidebar visibility, middleware, or the branch cookie as sufficient authorization for every mutation. Review each Server Action and detail query before expanding access beyond a trusted local installation.

### Commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the lockfile's dependencies. |
| `npm run dev` | Start the Turbopack development server. Add `-- --hostname 127.0.0.1` for computer-only access. |
| `npm run build` | Create an optimized build, including the project's build-time checks. |
| `npm run start` | Serve a previously built app. |
| `npm run lint` | Run ESLint. |
| `npx tsc --noEmit` | Check TypeScript without emitting output. |
| `npx prisma generate` | Regenerate Prisma Client after schema changes. |
| `npx prisma migrate deploy` | Apply existing migrations without creating new ones. |
| `npx prisma migrate dev --name <change_name>` | Create/apply a migration during development; use a disposable development database and review any reset prompt. |
| `npm run seed` | Insert sample records once on an empty, migrated database. |
| `npm run db:reset` | Destructive forced database reset; never use on records you need to retain. |

### Verification workflow

There is no automated test script configured in `package.json`. Clinical field serialization, additive migration structure, and product image storage/validation have targeted tests:

```bash
npx tsx --test lib/clinical-fields.test.ts lib/product-images.test.ts lib/patient-clinical-records.test.ts
```

For code changes, run:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Use a separate disposable copy/database for manual tests that create, void, adjust or delete records:

1. Confirm logged-out access to `/` redirects to `/login`.
2. Sign in and confirm the dashboard, rather than the starter screen, appears.
3. Confirm active navigation on list and detail pages.
4. Create a test patient, examination and appointment; check prescription printing.
5. Create a test product, adjust stock, and complete a partial-payment sale.
6. Verify stock reduction, receipt balance, subsequent payment and PAID status.
7. Void the test sale and verify stock restoration and exclusion from summaries.
8. Check finance totals, date filters and report charts.
9. Check both admin branch switching and staff branch context; test unauthorized cross-branch access separately rather than assuming it is blocked.
10. Sign out and confirm protected pages are no longer available.

## Current limitations

- No public registration, account-management screen, password-reset/change flow, or branch-management screen.
- SMS/email providers are terminal-logging stubs; no real delivery or automatic reminder scheduling.
- No integrated payment processing, refunds, tax engine, or complete accounting ledger.
- Branch and role authorization are incomplete: several detail lookups and actions operate by record ID without enforcing the current branch or admin role. Patient history can include records from multiple branches.
- Validation and error feedback are limited. Some delete actions swallow errors, stock adjustments can go negative, and destructive UI actions lack explicit confirmation dialogs.
- Payment creation and sale-balance updates are separate operations; concurrent writes need stronger safeguards. Receipt numbering is based on the sale count and is not designed for robust concurrent issuance.
- Money is stored as floating-point values, which can introduce rounding differences.
- The seed is not repeat-safe or atomic. It should not be used as an upgrade script.
- No built-in backup/restore interface, audit trail, import/export interface, or comprehensive automated workflow test suite.

These notes describe the current implementation, not a claim that all workflows have been exhaustively tested or that the application is ready for untrusted network access.
