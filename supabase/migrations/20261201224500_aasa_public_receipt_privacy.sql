-- Public QR verification confirms a receipt without disclosing member identity.
-- Keep the RPC response shape stable for the existing client.
create or replace function public.aasa_verify_payment_receipt(p_qr_token uuid)
returns table(
  valid boolean,
  receipt_number text,
  amount_paid numeric,
  currency text,
  member_number text,
  member_name text,
  purpose text,
  issued_at timestamptz,
  receipt_status text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    (r.voided_at is null) as valid,
    r.receipt_number,
    p.amount_paid,
    p.currency,
    case
      when length(coalesce(m.member_number,'')) > 4
      then '••••' || right(m.member_number,4)
      else '••••'
    end as member_number,
    case
      when nullif(btrim(m.full_name),'') is not null
      then left(btrim(m.full_name),1) || '••••'
      else '••••'
    end as member_name,
    o.purpose,
    r.issued_at,
    case when r.voided_at is null then 'valid' else 'voided' end as receipt_status
  from public.aasa_receipts r
  join public.aasa_payments p on p.id=r.payment_id
  join public.aasa_payment_obligations o on o.id=p.obligation_id
  join public.aasa_members m on m.id=p.member_id
  where r.qr_token=p_qr_token
  limit 1;
$function$;

revoke all on function public.aasa_verify_payment_receipt(uuid) from public;
grant execute on function public.aasa_verify_payment_receipt(uuid) to anon, authenticated;
