# AASA ID Center — Membership Categories & Leadership Rank Model

**Status:** Approved product direction; design specification only. No schema, application, or Production changes have been made.
**Target branch:** `feature/id-center-enterprise-upgrade`

## 1. Purpose

Add a governed identity-classification layer to AASA ID cards so the printed and digital credential can distinguish a member's membership category from their current leadership appointment. These are separate concepts and must never be inferred from one another.

## 2. Two independent classifications

### A. Membership category

This describes the member's standing or recognition within AASA, not an office held.

- Ordinary / Registered Member
- Life Member
- Honorary Member
- Distinguished Member

A category change requires an authorised membership/governance approval, effective date, approving actor, reason, and retained history. Existing `aasa_members.membership_type` values must be inventoried before deciding whether to extend that field or introduce a dedicated controlled category table. Do not silently reinterpret existing values.

### B. Leadership rank / designation

This is derived from approved, current governance records and is time-bound.

- Patron / Grand Patron — only when an explicitly approved patron appointment/designation exists
- National Executive — active national-level executive appointment
- State / Branch Executive — active branch-level executive appointment
- Committee / Official — active committee appointment or approved committee office
- Registered Member — fallback when no current qualifying leadership appointment exists

The exact mapping from position titles to rank bands must be maintained in an authorised configuration/mapping table, not inferred from free-text title matching. Branch/chapter scope must be retained with the appointment.

## 3. Existing source-of-truth integration found in repository

The current `src/GovernanceModule.tsx` already reads:
- `aasa_positions` (position title, description, status and term dates)
- `aasa_leadership_appointments` (member, position, start/end dates, status, approver)
- `aasa_committees` and `aasa_committee_members` (committee assignment, role and service dates)

The current `src/MembershipModule.tsx` reads and writes `aasa_members.membership_type`, with the ordinary membership form defaulting to `ordinary`.

The current `src/IDCenterModule.tsx` reads `membership_type` and prints it as the card's member type. It does not currently load leadership appointments or committee assignments. The public verification Edge Function returns `membership_type` but no leadership designation.

Therefore, the safest integration is to use Governance as the source of truth for leadership rank, and Membership as the source of truth for membership category. ID Center should display a controlled, server-resolved credential snapshot rather than accept rank text from the browser.

## 4. Card display rules

Front of card:
- AASA crest and association name
- Member photograph and full name
- Membership number and card serial
- Membership category
- Current leadership designation (only if verified and current)
- Branch/chapter (when configured and approved)
- Credential status

Visual treatment:
- Distinct, accessible card accents for the five leadership bands.
- Separate compact membership-category label/badge; do not use the same colour channel to imply both category and office.
- Patron/Grand Patron designations require explicit approval and must not be granted merely because someone is an honorary member.
- Standard members retain the standard AASA design; no visual treatment should imply government identity or legal authority.

Reverse of card:
- QR verification and minimal public verification instructions.
- Do not print residential address, phone, email, date of birth, nationality, LGA, ward, or occupation.
- Public verification may disclose the member name, member number, membership category, current approved designation, card reference and credential status only if AASA approves those fields.

## 5. Appointment and expiry behaviour

- A leadership rank is active only while its underlying appointment is approved, active, within its effective dates, and associated with an active member.
- When an appointment ends, the current designation is removed from the live card view; the appointment history remains.
- If a member has multiple current appointments, resolve a single primary card designation using an explicit priority/configuration rule; show secondary appointments only in the member/admin profile.
- A committee member is not automatically a Committee Official. Committee office/role and general committee membership must be distinguished.
- A Patron designation is a governed appointment/category with its own approval and effective period.
- Membership category and leadership appointment must each have independent history and approval records.

## 6. Security and data integrity requirements

- No self-assigned rank or membership category.
- Separate permissions for viewing, assigning, approving, ending and configuring designations.
- Database/RPC enforcement is authoritative; frontend hiding is not security.
- Audit every assignment, approval, amendment, expiry and revocation with actor, timestamp, reason and before/after values.
- Prevent overlapping active primary appointments where AASA policy requires exclusivity.
- Public verification must never expose internal approval notes, private member profile data, or raw storage paths.
- Existing cards, member numbers, QR tokens and historical records must remain compatible.

## 7. Required pre-implementation checks

1. Inspect live schemas, constraints, RLS, grants and policies for governance and membership tables.
2. Inventory actual membership_type values and active/inactive appointment records; do not guess current counts.
3. Confirm AASA's official national/state/branch hierarchy and the authorised list of positions that map to each rank.
4. Confirm who may approve Patron, Life, Honorary and Distinguished designations.
5. Define card validity and whether leadership designation expiry changes the card itself or only its displayed designation.
6. Add isolated database tests for current appointment resolution, expired appointments, ended appointments, multiple appointments, unauthorised assignment, audit history and public verification disclosure.

## 8. Explicit non-goals for this design step

- No Production database changes or data updates.
- No migrations or deployment.
- No automatic promotion of current members or existing officers.
- No changes to existing membership categories until their live values and AASA policy are reviewed.
- No paid Supabase Development Branch creation.

## 9. Acceptance criteria

- Membership category and leadership rank are separate fields/concepts with separate permissions and histories.
- Rank is derived from verified governance appointments, not a client-provided string.
- Expired/ended appointments are never displayed as current.
- Public QR verification shows only AASA-approved minimal fields and the current status.
- Existing cards and QR links continue to verify.
- English, Hausa, Arabic, RTL, mobile and print layouts are tested.
- Automated database and browser tests pass before production release.
