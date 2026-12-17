#!/usr/bin/env bash
set -euo pipefail

ACTOR="20000000-0000-0000-0000-000000000001"
MEMBER="10000000-0000-0000-0000-000000000001"
INACTIVE="10000000-0000-0000-0000-000000000002"
NO_PHOTO="10000000-0000-0000-0000-000000000003"
export PGOPTIONS="-c request.jwt.claim.sub=$ACTOR -c aasa.test.can_issue=true"

psql -v ON_ERROR_STOP=1 -f tests/id-center/postgres_fixture.sql

pass() { printf 'PASS: %s\n' "$1"; }
fail() { printf 'FAIL: %s\n' "$1" >&2; exit 1; }

# Normal issuance.
CARD_ID="$(psql -XAt -v ON_ERROR_STOP=1 -c "SELECT (public.aasa_issue_member_card('$MEMBER')).id")"
[[ -n "$CARD_ID" ]] || fail "normal issue returns card id"
pass "real Production issue RPC body creates one active card"

# Sequential duplicate must be rejected by the RPC's existing guard.
if psql -Xq -v ON_ERROR_STOP=1 -c "SELECT public.aasa_issue_member_card('$MEMBER')" > /tmp/duplicate.log 2>&1; then
  fail "sequential duplicate was unexpectedly accepted"
fi
grep -q "This member already has an active card" /tmp/duplicate.log || fail "sequential duplicate returned unexpected error"
pass "sequential duplicate is rejected with the expected message"

# Eligibility guards.
for pair in "$INACTIVE:inactive member" "$NO_PHOTO:member without photo"; do
  id="${pair%%:*}"; label="${pair#*:}"
  if psql -Xq -v ON_ERROR_STOP=1 -c "SELECT public.aasa_issue_member_card('$id')" > /tmp/eligibility.log 2>&1; then
    fail "$label was unexpectedly issued"
  fi
  grep -q "Only active members with a verified photograph may receive a card" /tmp/eligibility.log || fail "$label returned unexpected error"
  pass "eligibility guard rejects $label"
done

# Permission guard.
if PGOPTIONS="-c request.jwt.claim.sub=$ACTOR -c aasa.test.can_issue=false" psql -Xq -v ON_ERROR_STOP=1 -c "SELECT public.aasa_issue_member_card('10000000-0000-0000-0000-000000000004')" > /tmp/permission.log 2>&1; then
  fail "unauthorized issuance was unexpectedly accepted"
fi
grep -q "Not authorised to issue membership cards" /tmp/permission.log || fail "permission check returned unexpected error"
pass "permission guard rejects unauthorized issuer"

# Revoke and reissue must preserve historical row and audit events.
psql -Xq -v ON_ERROR_STOP=1 -c "SELECT public.aasa_revoke_member_card('$CARD_ID')"
NEW_CARD_ID="$(psql -XAt -v ON_ERROR_STOP=1 -c "SELECT (public.aasa_issue_member_card('$MEMBER')).id")"
[[ -n "$NEW_CARD_ID" && "$NEW_CARD_ID" != "$CARD_ID" ]] || fail "reissue did not create a new card"
COUNTS="$(psql -XAt -F ':' -v ON_ERROR_STOP=1 -c "SELECT count(*),count(*) FILTER (WHERE status='active'),count(*) FILTER (WHERE status='revoked') FROM public.aasa_member_cards WHERE member_id='$MEMBER'")"
[[ "$COUNTS" == "2:1:1" ]] || fail "history/active counts incorrect: $COUNTS"
AUDIT="$(psql -XAt -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM public.aasa_audit_log WHERE action_key IN ('membership.card.issue','membership.card.revoke')")"
[[ "$AUDIT" == "3" ]] || fail "expected three issue/revoke audit events, got $AUDIT"
pass "revoke then reissue preserves history and audit trail"

# Concurrency: both calls pass the RPC's pre-insert SELECT before either INSERT.
# The delay is only in this disposable test database to force the race window.
psql -Xq -v ON_ERROR_STOP=1 -c "INSERT INTO public.aasa_members(id,status,photo_path) VALUES ('10000000-0000-0000-0000-000000000005','active','members/concurrent.jpg')"
psql -Xq -v ON_ERROR_STOP=1 -c "
CREATE FUNCTION public.test_delay_card_insert() RETURNS trigger LANGUAGE plpgsql AS \$\$
BEGIN PERFORM pg_sleep(1.5); RETURN NEW; END
\$\$;
CREATE TRIGGER test_delay_card_insert BEFORE INSERT ON public.aasa_member_cards
FOR EACH ROW WHEN (NEW.member_id='10000000-0000-0000-0000-000000000005'::uuid)
EXECUTE FUNCTION public.test_delay_card_insert();
"

set +e
psql -Xq -v ON_ERROR_STOP=1 -c "SELECT public.aasa_issue_member_card('10000000-0000-0000-0000-000000000005')" >/tmp/concurrent_a.log 2>&1 &
PID_A=$!
sleep 0.2
psql -Xq -v ON_ERROR_STOP=1 -c "SELECT public.aasa_issue_member_card('10000000-0000-0000-0000-000000000005')" >/tmp/concurrent_b.log 2>&1 &
PID_B=$!
wait "$PID_A"; STATUS_A=$?
wait "$PID_B"; STATUS_B=$?
set -e

SUCCESS=0
FAILURES=0
[[ "$STATUS_A" -eq 0 ]] && SUCCESS=$((SUCCESS+1)) || FAILURES=$((FAILURES+1))
[[ "$STATUS_B" -eq 0 ]] && SUCCESS=$((SUCCESS+1)) || FAILURES=$((FAILURES+1))
[[ "$SUCCESS" -eq 1 && "$FAILURES" -eq 1 ]] || {
  cat /tmp/concurrent_a.log /tmp/concurrent_b.log
  fail "expected exactly one concurrent issue success and one failure (success=$SUCCESS failures=$FAILURES)"
}
grep -Eqi "duplicate key value violates unique constraint|already has an active card" /tmp/concurrent_a.log /tmp/concurrent_b.log || fail "concurrent loser did not receive expected duplicate protection"
CONCURRENT_COUNTS="$(psql -XAt -F ':' -v ON_ERROR_STOP=1 -c "SELECT count(*),count(*) FILTER (WHERE status='active') FROM public.aasa_member_cards WHERE member_id='10000000-0000-0000-0000-000000000005'")"
[[ "$CONCURRENT_COUNTS" == "1:1" ]] || fail "concurrency left unexpected rows: $CONCURRENT_COUNTS"
pass "two simultaneous calls produce exactly one active card"

echo "All PostgreSQL ID Center integration tests passed."
