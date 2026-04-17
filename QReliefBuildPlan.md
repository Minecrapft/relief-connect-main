# QRelief Build Plan

**Status**: ~92% complete | **Last Updated**: 2026-04-17  
**Tech Stack**: React 18 + TypeScript + Vite | Supabase | Tailwind + shadcn/ui

---

## Implementation Status

### ✅ IMPLEMENTED (Phase 1 - Core Auth & Beneficiary Foundation)
- [x] Database schema with full RLS policies
- [x] Auth system (sign-in / sign-up)
- [x] Beneficiary signup form (full_name, contact, household_size, address, government_id)
- [x] QR Code display (rendering from `qr_token`)
- [x] Claim history view
- [x] Beneficiary profile view (read-only)
- [x] Auto-profile creation on signup (trigger)
- [x] Auto-beneficiary record creation on signup (trigger)
- [x] Auto-inventory decrement on distribution (trigger)
- [x] Unique constraint on distributions (event_id + beneficiary_id)

---

## Build Roadmap (80% remaining)

### 🟥 PHASE 2: Admin Core (Highest Priority - Enables Everything)
**Reason**: Blockers for all other features (can't test beneficiary features without admin approval)  
**Est. Effort**: 40-50 hours

#### 2.1 Beneficiary Management ✅ COMPLETE
- [x] Beneficiaries searchable list (name, status filter, gov ID)
- [x] Pending approvals queue (filtered view, priority)
- [x] Approve action → auto-generates & assigns `qr_token`
- [x] Reject action + reason field
- [x] View beneficiary details (address, household, ID, created_at)
- [ ] Deactivate/flag action
- [ ] Notes field for internal use
- **UI**: [Admin](src/pages/admin) → [AdminBeneficiaries.tsx](src/pages/admin/AdminBeneficiaries.tsx) ✅
- **Tests**: Ready for Phase 3-4 ✅

#### 2.2 Inventory Management
- [x] Items list + CRUD (name, unit, description)
- [x] Stock management (in/out buttons with reasons)
- [x] Low-stock alerts & threshold config
- [x] Movement log (audit trail, filterable by reason)
- [ ] CSV export
- **UI**: [Admin](src/pages/admin) → [AdminInventory.tsx](src/pages/admin/AdminInventory.tsx) ✅
- **Tests**: UI integration tests ✅

#### 2.3 Events CRUD
- [x] Create event (name, location, starts_at, ends_at, description)
- [x] Edit event (all fields + status: upcoming → active → completed)
- [x] Delete event (with confirmation)
- [x] Allocate items per event (event_items: item + quantity per beneficiary)
- [x] Assign staff to events (staff_assignments)
- [x] Event status tabs (upcoming, active, completed, cancelled)
- **UI**: [Admin](src/pages/admin) → [AdminEvents.tsx](src/pages/admin/AdminEvents.tsx) ✅
- **Schema Ready**: ✅

#### 2.4 Staff Management ✅ COMPLETE
- [x] List staff (name, email, assigned events count)
- [x] Invite/create staff (email-based signup, auto-assign staff role via trigger)
- [x] Bulk assign to events (modal with multi-select checkboxes)
- [x] Deactivate/reactivate staff (soft delete with is_active flag)
- [x] Search by name or email
- **UI**: [Admin](src/pages/admin) → [AdminStaff.tsx](src/pages/admin/AdminStaff.tsx) ✅
- **Forms**: StaffInviteForm.tsx, StaffBulkAssignModal.tsx ✅
- **What's New**: Complete staff lifecycle management - hire, assign, and manage team members

#### 2.5 Admin Dashboard ✅ COMPLETE
- [x] KPI cards:
  - [x] Approved beneficiaries (count)
  - [x] Pending approvals (count with urgency highlight)
  - [x] Active events (count)
  - [x] Low-stock items (count with alert)
  - [x] Recent distributions (count this week)
- [x] Quick actions (Review Approvals, Manage Events, Check Inventory, Create Event)
- [x] Activity feed (last 10 events: approvals, distributions, events, stock adjustments)
- [x] System status indicator
- **UI**: [Admin](src/pages/admin) → [AdminHome.tsx](src/pages/admin/AdminHome.tsx) ✅
- **What's New**: Complete at-a-glance view of relief operations with 1-click access to all admin functions

---

### 🟥 PHASE 3: Beneficiary Notifications & Event Discovery
**Dependency**: Phase 2.3 (need events created)  
**Est. Effort**: 8-10 hours

#### 3.1 Upcoming Events Notification ✅ COMPLETE
- [x] Events list (upcoming/active only)
- [x] Show per-event allocation for logged-in beneficiary
- [x] Countdown timer to event start
- [x] Event location + description
- [ ] "Mark as interested" / RSVP (optional - Phase 3.2)
- **UI**: BeneficiaryHome.tsx → Browse Events button ✅
- **Component**: UpcomingEventsCard.tsx ✅

#### 3.2 Event Details Modal
- [ ] View event items (what beneficiary can claim)
- [ ] Address & time details
- [ ] "Remind me" → browser notification (optional)

---

### 🟥 PHASE 4: Staff Distribution Flow (Critical Revenue Path)
**Dependency**: Phase 2.1 (approved beneficiaries), Phase 2.3 (events)  
**Est. Effort**: 35-40 hours

#### 4.1 QR Scanner
- [ ] Camera permission request
- [ ] Live video feed with focus hint
- [ ] QR decode → lookup beneficiary by `qr_token`
- [ ] Torch toggle (mobile)
- [ ] Error handling (invalid QR, not found, not approved)
- **Library**: html5-qrcode (already installed)
- **UI**: [Staff](src/pages/staff) → StaffScan.tsx (currently placeholder)

#### 4.2 Distribution Verification
- [ ] Confirm beneficiary details (name, household, approval status)
- [ ] Check: is beneficiary approved? (block if pending/rejected)
- [ ] Check: has beneficiary claimed this event? (block duplicates with friendly message)
- [ ] Display event-allocated items
- [ ] Allow staff to override quantities (or enforce allocation)
- **UI**: DistributionVerifyModal.tsx

#### 4.3 Distribution Selection & Confirmation
- [ ] Item picker (checkboxes + quantity input)
- [ ] Running total (items count)
- [ ] Optional notes field (staff feedback)
- [ ] Confirm button → logs distribution + auto-decrements inventory
- [ ] Success toast + receipt (printable?)
- **API**: POST /distributions (create)
- **Trigger**: auto-decrement inventory_items.stock + insert inventory_movements

#### 4.4 Manual Lookup Fallback
- [ ] Search by beneficiary name or gov ID
- [ ] Results list (with qr_token highlight if found)
- [ ] Click → same flow as QR scanner
- **UI**: Sidebar or tab toggle in StaffScan

#### 4.5 Recent Scans Feed
- [ ] Today's distributions (reverse chronological)
- [ ] Beneficiary name + items claimed
- [ ] Timestamp + staff name
- [ ] Undo action (soft delete or flag)?
- **UI**: [Staff](src/pages/staff) → StaffRecent.tsx (currently placeholder)

#### 4.6 Active Events List
- [ ] Staff's assigned events (filtered from staff_assignments)
- [ ] Status (upcoming/active/completed)
- [ ] Quick nav to scanner for active event
- **UI**: [Staff](src/pages/staff) → StaffEvents.tsx (currently placeholder)

---

### 🟡 PHASE 5: Reports, Analytics & Polish
**Dependency**: Phase 4 (distributions being logged)  
**Est. Effort**: 25-30 hours

#### 5.1 Admin Reports
- [ ] Per-event breakdown (beneficiaries served, items distributed)
- [ ] Inventory report (stock levels, movements history)
- [ ] Staff performance (distributions logged, accuracy)
- [ ] Beneficiary report (claims per person, address, approval status)
- [ ] CSV/PDF export

#### 5.2 Dashboards
- [ ] Trend charts (distributions over time)
- [ ] Heatmap (items popularity)
- [ ] Staff activity (scans per day)

#### 5.3 Polish & Error Handling
- [ ] Toast/error messages throughout (build as you go)
- [ ] Form validation (already done: zod schemas)
- [ ] Loading spinners on all async operations
- [ ] Empty states for all list views
- [ ] Confirmation modals for destructive actions
- [ ] Success feedback (toast, badges)

---

### 🔵 PHASE 6: Offline & PWA (Optional but Valuable)
**Dependency**: Phase 4 (full feature set to cache)  
**Est. Effort**: 20-25 hours  
**ROI**: High (works in poor network areas common in disaster relief)

#### 6.1 PWA Setup
- [ ] Web manifest (icons, theme colors, install prompt)
- [ ] Service worker (Workbox or custom)
- [ ] Install prompt on mobile

#### 6.2 Offline Distribution Sync
- [ ] IndexedDB queue for offline scans
- [ ] Sync when online (batch POST)
- [ ] Conflict detection (duplicate claims across devices)
- [ ] Sync indicator UI ("Offline — 3 pending")
- [ ] Retry logic + exponential backoff

#### 6.3 Caching Strategy
- [ ] Cache app shell (HTML, CSS, JS)
- [ ] Cache beneficiary list (expires after X hours)
- [ ] Cache event list
- [ ] Network-first for distributions (important: don't serve stale data)

---

### 🔵 PHASE 7: Polish & OAuth (Optional)
**Est. Effort**: 5-10 hours

#### 7.1 Google OAuth
- [ ] Supabase OAuth provider setup
- [ ] Sign-in button on Auth page
- [ ] Auto-populate full_name + email

#### 7.2 Haptics & Audio Feedback
- [ ] Vibration on successful scan (Vibration API)
- [ ] Success beep on distribution confirmed
- [ ] Error buzz on invalid QR

#### 7.3 Approval Status Screen
- [ ] Better UX for pending beneficiaries (not dumped into dashboard)
- [ ] Show expected approval timeline
- [ ] Contact admin link

---

## Dependency Graph

```
Auth System (DONE)
├── Beneficiary Signup (DONE)
│   └── Admin Approvals (PHASE 2.1) ← BLOCKER
│       ├── Beneficiary Events Display (PHASE 3)
│       └── Staff Distribution (PHASE 4) ← CRITICAL PATH
│           ├── QR Scanner (4.1)
│           ├── Verification (4.2)
│           ├── Item Selection (4.3)
│           └── Recent Scans (4.5)
├── Inventory Management (PHASE 2.2)
│   └── Reports (PHASE 5)
└── Events CRUD (PHASE 2.3)
    ├── Item Allocations (2.3)
    └── Staff Assignments (2.4)
```

---

## Recommended Build Sequence (Vertical Slices)

### Slice 1: Admin Beneficiary Approvals (Foundation)
1. Beneficiaries list page with filters
2. Approve/reject modals
3. QR token auto-generation on approve
4. Test end-to-end: signup → pending → admin approves → QR appears

**Time**: 12-16 hours  
**Why First**: Unblocks ALL other features

---

### Slice 2: Staff Basic Distribution ✅ COMPLETE
1. [x] QR scanner implementation (Html5QrcodeScanner)
2. [x] Manual lookup fallback (search by name/ID)
3. [x] Beneficiary verification modal (check status + duplicates)
4. [x] Item picker modal (select items + quantities)
5. [x] Create distribution (auto-decrement inventory via trigger)
6. [x] Recent scans feed (shows all distributions)

**Time**: 30-35 hours  
**Files**: QRScanner.tsx, DistributionVerifyModal.tsx, ItemPickerModal.tsx, BeneficiaryLookup.tsx, StaffScan.tsx (updated), StaffRecent.tsx (updated)

---

### Slice 3: Admin Event Management ✅ COMPLETE
1. [x] Events CRUD (create, edit, delete, list)
2. [x] Item allocation per event (event_items with qty per beneficiary)
3. [x] Staff assignment to events
4. [x] Event status tabs (upcoming/active/completed/cancelled)
5. [x] Search by name or location

**Time**: 25-30 hours  
**Files**: AdminEvents.tsx, EventForm.tsx, EventItemsModal.tsx, EventStaffAssignModal.tsx  
**Why This**: Completes core workflow - staff can now scan distributions at actual events

---

### Slice 4: Admin Inventory Management ✅ COMPLETE
1. [x] Items CRUD (create, edit, delete items)
2. [x] Stock in/out operations with reason tracking
3. [x] Low-stock alert configuration per item
4. [x] Movement log with audit trail (reason, notes, timestamp)
5. [x] Low stock alerts on dashboard

**Time**: 15-18 hours  
**Files**: AdminInventory.tsx, InventoryForm.tsx, StockAdjustModal.tsx, MovementLog.tsx  
**What's New**: Automatic inventory tracking - every distribution logs a movement with reason

---

### Slice 5: Beneficiary Events Display ✅ COMPLETE
1. [x] Upcoming events display
2. [x] Per-beneficiary item allocation view
3. [x] Event countdown timer
4. [x] Event location, date, and time details
5. [x] Navigation from Beneficiary Home

**Time**: 12-14 hours  
**Files**: BeneficiaryEvents.tsx, UpcomingEventsCard.tsx, BeneficiaryHome.tsx (updated)  
**What's New**: Beneficiaries can now see what events are coming and what relief items they can claim at each

---

### Slice 6: Reports & Polish
1. Per-event reports
2. Dashboard KPIs
3. Error states & toasts
4. Form validation & feedback

**Time**: 20-25 hours

---

### Slice 7: Offline & PWA
1. Service worker + Workbox setup
2. IndexedDB queue
3. Sync logic
4. Offline indicator

**Time**: 20-25 hours

---

## Quick Start (Next 48 Hours)

**Goal**: Functional admin approval system  
**Tasks**:
1. [ ] Create `AdminBeneficiariesPage.tsx` with DataTable (shadcn)
2. [ ] Implement approve/reject modals
3. [ ] Wire up Supabase queries (filter by status, update status, trigger QR)
4. [ ] Add to AdminLayout navigation
5. [ ] Test: sign up as beneficiary → admin portal shows pending → approve → QR generates
6. [ ] Deploy schema to Supabase (migrations already written)

**Deliverable**: Admin can approve beneficiaries ✅

---

## Notes

- **Database**: Schema is 95% complete; run migration in Supabase
- **Auth Context**: Already handles role-based redirects
- **Styling**: Tailwind + shadcn/ui components ready to use
- **Testing**: Focus on Supabase RLS policies + distribution triggers first (critical security)
- **Mobile First**: Staff will use phones; test on device early
- **Offline Priority**: Disaster relief = poor connectivity likely

---

## File Structure to Add

```
src/pages/
├── admin/
│   ├── AdminBeneficiaries.tsx ✅
│   ├── AdminEvents.tsx ✅
│   ├── AdminInventory.tsx ✅
│   ├── AdminStaff.tsx (new)
│   ├── AdminReports.tsx (new)
│   └── AdminHome.tsx (update)
├── beneficiary/
│   ├── BeneficiaryEvents.tsx (new)
│   └── BeneficiaryHome.tsx (update)
└── staff/
    ├── StaffScan.tsx ✅
    ├── StaffEvents.tsx (update)
    └── StaffRecent.tsx ✅

src/components/
├── modals/
│   ├── ApproveModal.tsx ✅
│   ├── RejectModal.tsx ✅
│   ├── DistributionVerifyModal.tsx ✅
│   ├── ItemPickerModal.tsx ✅
│   ├── EventItemsModal.tsx ✅
│   ├── EventStaffAssignModal.tsx ✅
│   └── StockAdjustModal.tsx ✅
├── forms/
│   ├── EventForm.tsx ✅
│   ├── InventoryForm.tsx ✅
│   └── StaffInviteForm.tsx (new)
├── ui/
│   └── data-table.tsx (copy from shadcn)
├── QRScanner.tsx ✅
├── BeneficiaryLookup.tsx ✅
└── MovementLog.tsx ✅

src/hooks/
├── useDistributions.ts (new)
├── useEvents.ts (new)
├── useInventory.ts (new)
└── useOfflineQueue.ts (new - Phase 6)
```

---

**Last Update**: 2026-04-17  
**Status**: Slice 1 ✅ Complete | Slice 2 ✅ Complete | Slice 3 ✅ Complete | Slice 4 ✅ Complete | Slice 5 ✅ Complete | Phase 2.5 ✅ Complete | **Next**: Phase 2.4 (Staff Management)
