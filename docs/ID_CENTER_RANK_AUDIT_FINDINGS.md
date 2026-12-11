# AASA ID Center — Rank Integration Audit Findings

**Date:** 2026-12-07  
**Scope:** Read-only source and live database inspection for membership-category and leadership-rank integration.  
**Status:** Phase 1 rank audit — partial; no schema or application changes made.

## Confirmed source findings

- `src/MembershipModule.tsx` stores membership classification in `aasa_members.membership_type`; the registration form defaults new records to `ordinary`.
- `src/IDCenterModule.tsx` currently reads and prints `membership_type` as the member type. It does not load leadership appointments or committee records.
- `src/GovernanceModule.tsx` already manages positions, leadership appointments, committees and committee assignments.
- The public verification Edge Function currently returns `membership_type`, but no leadership designation.
- The ID card reverse currently includes multiple private profile fields; remove these from the physical card in the privacy workstream.

## Confirmed live database findings

Read-only catalog and aggregate queries against AASA Production confirmed:

| Object | Finding |
|---|---|
| `aasa_members` | RLS enabled |
| `aasa_positions` | RLS enabled |
| `aasa_leadership_appointments` | RLS enabled |
| `aasa_committees` | RLS enabled |
| `aasa_committee_members` | RLS enabled |

All five tables have authenticated policies for the relevant create/read/update actions, with super-admin-only delete policies. Exact policy expressions and grants still require a separate detailed authorization review before relying on them for new rank assignment operations.

Current aggregate membership inventory:
- `ordinary`: 47 records
- `honorary`: 1 record
- Member status: 46 active, 2 pending

Governance data inventory at audit time:
- `aasa_positions`: 0 records
- `aasa_leadership_appointments`: 0 records
- `aasa_committees`: 0 records
- `aasa_committee_members`: 0 records

The absence of governance rows means no current leadership rank can be derived from the live Governance register today. Do not assign a rank based on names, assumptions or the current dashboard administrator.

Schema observations:
- Leadership appointments already contain `approval_status`, `approved_by`, `start_date`, `end_date` and `status`.
- Committee assignments include `committee_role`, `role_key`, `joined_on`, `left_on` and `ended_at`.
- The inspected `aasa_positions` and `aasa_leadership_appointments` schemas do not expose an explicit branch/chapter scope or a rank-band field. A rank resolver must not infer national/state/branch scope from a free-text position title.

## Design decision

1. Keep membership category independent from leadership rank.
2. Preserve existing `ordinary` and `honorary` values; do not migrate or rename them in this phase.
3. Life Member and Distinguished Member require an approved membership-category process and audit history; they must not be silently encoded as leadership appointments.
4. Patron / Grand Patron require a separately approved honorary designation with dates and audit evidence.
5. National Executive, State / Branch Executive and Committee / Official must be resolved from approved governance records with explicit scope/rank metadata.
6. Registered Member is the fallback designation when no current qualifying appointment exists.
7. Public verification should show only approved, non-sensitive classification fields after the live status check.

## Blocking decisions / next evidence

- AASA must provide/confirm the official list of national, state, branch and committee offices and the hierarchy between them.
- AASA must confirm which role(s) are allowed to approve Patron/Grand Patron, Life Member and Distinguished Member designations.
- Governance module needs real, authorised position and appointment records before production rank labels can be safely populated.
- Review exact RLS expressions, grants, approval transitions, and audit-event coverage before adding any new write path.
- Define whether a leadership appointment ending changes only the printed designation or triggers card replacement/reissue.

## Safety statement

No Production rows were inserted, updated or deleted. No migration, deployment, or card reissue was performed. No paid Supabase Development Branch was created. The audit does not certify that all Governance RLS policies have been penetration-tested.
