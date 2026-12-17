# AASA ID Center — One Active Card per Member: Migration Proposal

**Status:** Draft for review only — NOT an executable migration and NOT applied to any database.  
**Production evidence date:** 2026-12-06  
**Target branch:** `feature/id-center-enterprise-upgrade`

## 1. Problem confirmed in the live catalog

The live `public.aasa_member_cards` table has unique constraints for `card_number` and `qr_token`, but no unique constraint/index enforcing one active card per `member_id`.

The current `aasa_issue_member_card(uuid)` RPC checks for an existing active card and then inserts. Two concurrent calls for the same member can both pass the check before either inserts. Current data has 45 active and 2 revoked cards; a duplicate scan returned no duplicate active member IDs. The absence of current duplicates does not eliminate the race.

## 2. Proposed database invariant

Create a partial unique index:

```sql
CREATE UNIQUE INDEX aasa_member_cards_one_active_per_member_uidx
ON public.aasa_member_cards (member_id)
WHERE status = 'active';
```

This allows a member to retain historical revoked/expired cards while ensuring at most one active card exists at any instant. Existing unique card-number and QR-token constraints remain unchanged.

## 3. Mandatory preflight

Run these read-only checks immediately before the migration:

```sql
SELECT member_id, count(*) AS active_cards
FROM public.aasa_member_cards
WHERE status = 'active'
GROUP BY member_id
HAVING count(*) > 1;

SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'aasa_member_cards';
```

Expected result: first query returns zero rows; second confirms no index with the proposed name already exists. If duplicates are returned, STOP. Do not revoke, delete, or merge cards automatically. A responsible ID Center administrator must review the records and choose which credential remains active, preserving audit history.

## 4. Proposed migration body (review copy only)

```sql
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.aasa_member_cards
    WHERE status = 'active'
    GROUP BY member_id
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Cannot enforce one active card per member: duplicate active cards require manual review';
  END IF;
END
$$;

CREATE UNIQUE INDEX aasa_member_cards_one_active_per_member_uidx
ON public.aasa_member_cards (member_id)
WHERE status = 'active';
```

This is a proposal for the standard migration path. The deployment owner must review expected lock/write impact and the migration runner's transaction behaviour before choosing the final execution method. Do not use `CREATE INDEX CONCURRENTLY` inside a transaction-wrapped migration.

## 5. RPC and UI behaviour

- Keep the existing eligibility and permission checks in `aasa_issue_member_card`.
- Keep the existing pre-insert active-card check for a clear fast failure.
- Add explicit handling for a unique violation from the new index so a concurrent second request returns a stable, user-friendly “member already has an active card” outcome.
- Do not convert unrelated unique violations (card-number or QR-token collision) into the same message. Inspect the violated constraint name before mapping the error.
- Preserve existing card numbers, QR tokens, revoked records, and audit events.
- Ensure the frontend refreshes the card list after a duplicate/concurrent issue response.

## 6. Required tests before production

1. **Preflight:** duplicate-active scan returns zero rows.
2. **Normal issue:** eligible active member with photo and permission receives one active card.
3. **Eligibility denied:** inactive member or member without photo cannot receive a card.
4. **Permission denied:** caller without `cards.issue` cannot issue.
5. **Sequential duplicate:** second issue for same member fails without adding a second active card.
6. **Concurrent duplicate:** run two independent sessions issuing for the same eligible member at the same time; exactly one succeeds and the database retains exactly one active card.
7. **History:** after revoke, a new issue may create a new active card while the revoked record remains.
8. **Token/card uniqueness:** existing unique constraints continue to reject collisions.
9. **Audit:** successful issue and revoke events remain attributable to the actor and card.
10. **Regression:** existing QR verification links and revoked-card verification outcomes remain unchanged.

Use a non-production database or a controlled test member for write tests. Do not use a real member record to simulate concurrency in production.

## 7. Rollback and release controls

- Back up and verify restore readiness before any production migration.
- Confirm no duplicate active cards immediately before index creation.
- If index creation fails, inspect the exact error; do not drop existing constraints or alter card history as an automatic retry.
- If the migration is applied and application code needs rollback, the index may be removed only through a separately reviewed rollback plan; doing so reopens the concurrency risk.
- Deploy application error mapping only after migration compatibility is confirmed.
- Require explicit release approval before production execution.

## 8. Current state

No migration file was created, no SQL DDL was executed, and no production data or application code was changed as part of this proposal. This document is for review and test planning only.
