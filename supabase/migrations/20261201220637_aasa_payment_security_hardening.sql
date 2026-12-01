-- AASA Payments & Receipts security hardening.
-- Existing financial records are preserved; no payment or receipt rows are modified.

revoke all on table public.aasa_payment_obligations from anon, authenticated;
revoke all on table public.aasa_payments from anon, authenticated;
revoke all on table public.aasa_receipts from anon, authenticated;
revoke all on table public.aasa_payment_audit_logs from anon, authenticated;

grant select on table public.aasa_payment_obligations to authenticated;
grant select on table public.aasa_payments to authenticated;
grant select on table public.aasa_receipts to authenticated;
grant select on table public.aasa_payment_audit_logs to authenticated;

alter function public.aasa_create_payment_obligation(uuid,text,numeric,text,date) set search_path = '';
alter function public.aasa_list_payment_members() set search_path = '';
alter function public.aasa_list_payment_obligations() set search_path = '';
alter function public.aasa_record_member_payment(uuid,numeric,text,text,timestamptz) set search_path = '';
alter function public.aasa_verify_payment_receipt(uuid) set search_path = '';

create unique index if not exists aasa_payments_real_transaction_reference_uidx
on public.aasa_payments (lower(btrim(transaction_reference)))
where not is_test_record and nullif(btrim(transaction_reference), '') is not null;

revoke all on function public.aasa_create_payment_obligation(uuid,text,numeric,text,date) from public, anon;
revoke all on function public.aasa_list_payment_members() from public, anon;
revoke all on function public.aasa_list_payment_obligations() from public, anon;
revoke all on function public.aasa_record_member_payment(uuid,numeric,text,text,timestamptz) from public, anon;
revoke all on function public.aasa_verify_payment_receipt(uuid) from public;

grant execute on function public.aasa_create_payment_obligation(uuid,text,numeric,text,date) to authenticated;
grant execute on function public.aasa_list_payment_members() to authenticated;
grant execute on function public.aasa_list_payment_obligations() to authenticated;
grant execute on function public.aasa_record_member_payment(uuid,numeric,text,text,timestamptz) to authenticated;
grant execute on function public.aasa_verify_payment_receipt(uuid) to anon, authenticated;
