# QRelief – Disaster Relief Distribution Management

> **Status: ~92% complete** · Last updated: 2026-04-17  
> *A production‑ready system for managing beneficiary approvals, inventory, event distribution, and QR‑based staff workflows.*

QRelief helps humanitarian organizations distribute relief items efficiently. Beneficiaries sign up, get approved, receive a unique QR code, and claim items at events. Staff scan QR codes, verify eligibility, and log distributions – all with real‑time inventory tracking.

Built for **offline‑first disaster scenarios** (PWA + optional sync) but works great online too.

---

## ✨ Key Features (What’s Already Built)

| Role | Capabilities |
|------|---------------|
| **Admin** | Approve/reject beneficiaries, manage inventory (stock in/out, low‑stock alerts), create/edit events, assign staff, view dashboard KPIs and activity feed. |
| **Beneficiary** | Sign up (auto‑creates profile & pending beneficiary record), view personal QR code, see upcoming events with allocated items, claim history. |
| **Staff** | Scan QR codes, manually lookup beneficiaries, verify eligibility, pick items to distribute, log distribution (auto‑decrements inventory), view recent scans and assigned events. |

**Core automation:**  
- QR token auto‑generated on admin approval.  
- Inventory stock automatically reduced on each distribution (with audit trail).  
- Duplicate claims at the same event are blocked.  
- Staff role auto‑assigned on invite.

---

## 🧱 Tech Stack

- **Frontend:** React 18 + TypeScript + Vite  
- **UI:** Tailwind CSS + shadcn/ui components  
- **Backend & Auth:** Supabase (PostgreSQL, Row Level Security, Auth)  
- **QR scanning:** `html5-qrcode` (camera + manual fallback)  
- **State & Data:** React Query (TanStack) + Supabase JS client  
- **PWA (planned):** Workbox + IndexedDB for offline sync

---

## 📦 Current Implementation Status

### ✅ Fully implemented slices

- [x] Auth system (sign‑in / sign‑up) + role‑based redirects  
- [x] Beneficiary signup & auto‑profile creation  
- [x] Admin beneficiary list + approve/reject + QR token generation  
- [x] Admin inventory management (CRUD, stock adjustments, movement log, low‑stock alerts)  
- [x] Admin events CRUD (allocate items per event, assign staff, status tabs)  
- [x] Admin dashboard (KPIs, quick actions, activity feed)  
- [x] Staff QR scanner + manual lookup + distribution verification + item picker  
- [x] Staff recent scans feed + active events list  
- [x] Beneficiary upcoming events display + per‑event allocation view  

### 🚧 Remaining work (Phase 5–7)

- Admin reports (CSV/PDF exports)  
- Polish: loading states, empty states, confirmation modals  
- Offline + PWA (service worker, IndexedDB sync queue)  
- Optional: Google OAuth, haptics/audio feedback, better pending‑approval UX

See the full [Build Plan](#) (internal) for detailed dependency graph.

---

## 🚀 Getting Started (Development)

### 1. Clone & install dependencies

```bash
git clone https://github.com/your-org/qrelief.git
cd qrelief
npm install
```

### 2. Set up Supabase

- Create a Supabase project.
- Run the provided migration scripts (see `supabase/migrations`).
- Enable email auth (or Google OAuth if desired).
- Copy your `SUPABASE_URL` and `SUPABASE_ANON_KEY` into a `.env` file:

```env
VITE_SUPABASE_URL=your_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

### 3. Run the dev server

```bash
npm run dev
```

The app will open at `http://localhost:5173`.

### 4. (Optional) Seed demo data

A seed script is available to create an admin user, a few items, and a test event.  
*(Contact maintainers for the seed script – not included in public repo yet.)*

---

## 🧪 Testing RLS & Triggers

All critical business logic is enforced at the database level:

- **RLS policies** ensure beneficiaries can only see their own data, staff see assigned events, admins see everything.  
- **Triggers** automatically:  
  - Create a beneficiary record on signup  
  - Decrement inventory stock on distribution insert  
  - Log inventory movements for stock adjustments  
  - Prevent duplicate distributions (event + beneficiary)

To test, run the SQL test suite in `supabase/tests` (using `pgTAP` or Supabase's built-in testing).

---

## 📁 Project Structure (Key Folders)

```
src/
├── pages/
│   ├── admin/          # AdminHome, AdminBeneficiaries, AdminInventory, AdminEvents
│   ├── beneficiary/    # BeneficiaryHome, BeneficiaryEvents, QR display
│   └── staff/          # StaffScan, StaffRecent, StaffEvents
├── components/
│   ├── modals/         # Approve/Reject, DistributionVerify, ItemPicker, StockAdjust
│   ├── forms/          # EventForm, InventoryForm, StaffInviteForm
│   └── ui/             # data-table, toast, dialog (shadcn)
├── hooks/              # useAuth, useDistributions, useEvents, useInventory
├── lib/                # supabase client, utils, types
└── App.tsx
```

---

## 🤝 Contributing (for your team)

This is a private project – but if you’re a collaborator:

1. Branch from `main` (feature branches: `feat/…`, `fix/…`).  
2. Run `npm run lint` and `npm run type-check` before committing.  
3. Write clear commit messages (Conventional Commits preferred).  
4. Open a PR and request review from at least one other dev.


---

