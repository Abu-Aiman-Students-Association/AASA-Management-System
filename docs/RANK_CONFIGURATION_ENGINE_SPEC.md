# AASA Rank Configuration Engine — Technical Implementation Specification

**Phase:** Configuration engine foundation  
**Status:** Design committed to feature branch only. Not deployed.  
**Production changes:** None.

## 1. Objective

Create a controlled configuration layer for AASA's ID Center. It must keep membership category, governance office, rank band and organisational scope separate. Existing Governance tables remain the source of truth for appointment events; this engine adds explicit classification metadata and a safe resolver.

## 2. Confirmed current database constraints

- `aasa_members.membership_type` is constrained to `ordinary`, `associate`, `honorary`, and `life`. Current live inventory found 47 ordinary and 1 honorary. The earlier audit document's inventory was not a complete list of allowed values; this specification corrects that distinction.
- `aasa_positions.status`: `vacant`, `filled`, `inactive`.
- `aasa_leadership_appointments.status`: `active`, `completed`, `revoked`; it also has `approval_status`, `approved_by`, `start_date`, `end_date`, and `is_test_record`.
- `aasa_committee_members` has `committee_role`, `role_key`, `joined_on`, `left_on`, `ended_at`; its current primary key is `(committee_id, member_id)`. This means a member cannot be inserted a second time into the same committee after leaving unless the schema is redesigned. Preserve historical service without attempting a duplicate insert.
- Governance and member tables have audit triggers writing to `aasa_audit_log`.
- Existing permission keys include `executives.manage`, `committees.manage`, `committees.assigned.read`, `membership.read`, `membership.update`, and `membership.review`.
- Governance RLS currently allows `executives.manage` for position and appointment create/read/update; committee operations use `committees.manage`. Appointment INSERT currently requires `approved_by = auth.uid()`. This is not yet a complete separation of proposer and approver, so the rank engine must not claim a two-person approval workflow until one is implemented and tested.

## 3. Proposed data model

### 3.1 Rank band catalogue — `aasa_rank_bands`

Fields:
- `id` UUID primary key
- `rank_key` unique stable machine key
- `label_en`, `label_ha`, `label_ar`
- `description`
- `display_order`
- `card_accent_key` (restricted design token, never arbitrary CSS)
- `is_leadership_rank`
- `is_active`
- `created_by`, `created_at`, `updated_at`

No rank labels or rank bands are seeded as authoritative until AASA approves the hierarchy.

### 3.2 Organisational scopes — `aasa_organisation_scopes`

Fields:
- `id` UUID primary key
- `scope_key` stable key
- `scope_level` constrained to `national`, `state`, `branch`, `committee`
- `parent_scope_id` nullable self-reference
- `name`
- `state_code` / `state_name` where relevant
- `is_active`, audit timestamps and actor

This avoids guessing scope from a free-text position title. Exact AASA branch/state structure must be approved before seed data.

### 3.3 Position-to-rank mapping — `aasa_position_rank_mappings`

Fields:
- `position_id` FK to `aasa_positions`
- `rank_band_id` FK to `aasa_rank_bands`
- `scope_id` FK to `aasa_organisation_scopes`
- `is_primary_card_rank`
- effective start/end dates
- approved actor and reason

A position title alone does not determine rank. Only an explicitly configured mapping does.

### 3.4 Membership category history — `aasa_membership_category_history`

Fields:
- `id`, `member_id`, `category_key`
- `status` (proposed / approved / rejected / superseded)
- effective start/end dates
- `requested_by`, `approved_by`, `reason`
- `created_at`, `approved_at`

Do not rewrite existing `membership_type` values in this phase. First decide whether the current column remains the canonical current category or is later migrated to a governed category model. Existing allowed values must remain compatible.

### 3.5 Resolved credential view

A non-public, security-invoker view or a narrowly scoped RPC should resolve:
- current member category from the approved membership record
- current leadership rank from approved, non-test, active appointments
- appointment effective dates
- explicit position-rank mapping and organisation scope
- member and card active status

The resolver must fail closed: if there are zero or multiple ambiguous primary mappings, return no leadership rank rather than guessing. Public verification should expose only AASA-approved minimal fields and never private address, phone, nationality, ward, occupation or storage paths.

## 4. Approval and permission model

Proposed distinct permissions, subject to existing RBAC seeding conventions:
- `ranks.read`
- `ranks.configure`
- `ranks.assign`
- `ranks.approve`
- `membership.category.request`
- `membership.category.approve`

A requester must not approve their own designation. The database must enforce this, not only the UI. Record each proposal, approval, rejection, expiry, revocation and mapping change in the existing audit system with actor, timestamp, reason and before/after values.

Do not grant new permissions or write policies until the role-to-permission grant model and current policy expressions have been reviewed end-to-end.

## 5. Resolver rules

1. Member must be active.
2. Appointment must not be a test record.
3. Appointment status must be active and approval status must be the exact approved state confirmed from the live enum/check constraint.
4. Current date must fall within appointment effective dates.
5. Position must be active/filled and have exactly one valid mapping for the applicable scope.
6. If multiple qualifying primary appointments conflict, return an ambiguity state and do not print a rank.
7. Committee role membership alone does not imply a leadership rank. An explicitly configured committee office is required.
8. Membership category never grants a leadership rank. Honorary membership does not automatically imply Patron or Grand Patron.
9. Ended or revoked appointments are historical only.
10. A rank change should not silently revoke or reissue a card; the approved card refresh/reissue policy must be decided separately.

## 6. Implementation sequence

- Step A: confirm AASA's official rank hierarchy, role names, branch/state structure and approvers.
- Step B: build migration and isolated tests for catalogue, scopes, mapping and designation history.
- Step C: implement RLS, grants, permission seeds, audit coverage and no-self-approval rules.
- Step D: implement admin configuration and approval UI in Governance.
- Step E: implement the read-only rank resolver and add it to ID Center card preview.
- Step F: update public verification with minimal approved designation fields.
- Step G: test existing QR/card compatibility, expiry, revocation, ambiguity, permissions, concurrent approvals, multilingual UI and print layouts.
- Step H: deploy only after isolated tests pass and the production change is explicitly approved.

## 7. Current blockers

- No live Governance position, appointment, committee or committee-member rows were found in the audited production tables.
- Official rank hierarchy and position mapping have not been supplied/confirmed.
- Official state/branch structure and scope ownership have not been confirmed.
- Appointment approval-state values and current role grants require a further exact audit.
- The existing Governance UI writes appointment rows directly and uses one permission for both appointment creation and management; a separate proposal/approval workflow is required before the engine can safely issue official rank designations.

## 8. Safety boundary

This document is a technical specification only. It does not create tables, policies, functions, permissions, rank records, member designations or card updates. No Production data was changed. No paid Supabase Development Branch was created.
