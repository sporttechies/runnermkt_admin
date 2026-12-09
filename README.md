# RunnerMKT Admin console

For RunnerMKT staff: **admins** (sellers, accounts, later products/orders/payouts) and **owners** (also staff, audit log, settings).
Deploy it on its own address (for example `admin.runnermkt.com`) and keep it unlisted.

## Run it (PowerShell)

```powershell
pnpm install
Copy-Item .env.example .env.local
pnpm dev        # http://localhost:3102
```

- `NEXT_PUBLIC_API_URL` = the RunnerMKT API (default `http://localhost:4100`).
- On the API: add this app's address to `CORS_ORIGIN` and set `ADMIN_URL` (used in invite and reset emails).
- Create the first owner on the API: `pnpm create-owner -- you@company.com "Your Name"` (see the server README).
- Owners invite admins from **Staff**; the invite email lets them choose their own password.
- Sessions: admin 8 hours, owner 4 hours, kept in the browser tab only.
