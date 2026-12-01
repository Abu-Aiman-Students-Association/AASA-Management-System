alter table public.aasa_payments add column if not exists request_id uuid;
create unique index if not exists aasa_payments_request_id_uidx on public.aasa_payments(request_id) where request_id is not null;
drop function if exists public.aasa_record_member_payment(uuid,numeric,text,text,timestamp with time zone);
create function public.aasa_record_member_payment(p_obligation_id uuid,p_amount_paid numeric,p_payment_method text,p_transaction_reference text,p_paid_at timestamptz,p_request_id uuid)
returns table(payment_id uuid,receipt_id uuid,receipt_number text,qr_token uuid,amount_paid numeric,remaining_balance numeric,payment_status text)
language plpgsql security definer set search_path=''
as $function$
declare
 v_obligation public.aasa_payment_obligations%rowtype;
 v_existing public.aasa_payments%rowtype;
 v_paid numeric(14,2); v_balance numeric(14,2); v_payment_id uuid; v_receipt_id uuid;
 v_receipt_number text; v_qr uuid; v_reference text;
begin
 if auth.uid() is null or not public.aasa_has_permission('payments.create') then raise exception 'Not authorised to record member payments' using errcode='42501'; end if;
 if p_request_id is null then raise exception 'A unique payment request ID is required' using errcode='22023'; end if;
 if p_amount_paid is null or p_amount_paid<=0 or p_payment_method not in ('cash','bank_transfer','pos','online','cheque','other') then raise exception 'Provide a valid amount and payment method' using errcode='22023'; end if;
 v_reference:=nullif(btrim(coalesce(p_transaction_reference,'')),'');
 select * into v_obligation from public.aasa_payment_obligations where id=p_obligation_id for update;
 if not found then raise exception 'Payment obligation not found' using errcode='P0002'; end if;
 select * into v_existing from public.aasa_payments where request_id=p_request_id;
 if found then
  if v_existing.obligation_id<>p_obligation_id or v_existing.amount_paid<>p_amount_paid or v_existing.payment_method<>p_payment_method or coalesce(v_existing.transaction_reference,'')<>coalesce(v_reference,'') then
   raise exception 'Payment request ID was already used with different payment details' using errcode='23505';
  end if;
  select r.id,r.receipt_number,r.qr_token into v_receipt_id,v_receipt_number,v_qr from public.aasa_receipts r where r.payment_id=v_existing.id order by r.issued_at desc limit 1;
  if v_receipt_id is null then raise exception 'Original payment exists but receipt is missing; contact AASA finance support' using errcode='P0001'; end if;
  select coalesce(sum(p.amount_paid),0) into v_paid from public.aasa_payments p where p.obligation_id=p_obligation_id and not p.is_test_record;
  v_balance:=greatest(0,v_obligation.amount_due-v_paid);
  return query select v_existing.id,v_receipt_id,v_receipt_number,v_q,v_existing.amount_paid,v_balance,case when v_balance=0 then 'paid' else 'partially_paid' end;
  return;
 end if;
 if v_obligation.status='cancelled' then raise exception 'Payment obligation is cancelled' using errcode='P0002'; end if;
 if not exists(select 1 from public.aasa_members m where m.id=v_obligation.member_id and m.status='active' and not m.is_test_record) then raise exception 'Member is not eligible for payment recording' using errcode='23514'; end if;
 select coalesce(sum(p.amount_paid),0) into v_paid from public.aasa_payments p where p.obligation_id=p_obligation_id and not p.is_test_record;
 v_balance:=v_obligation.amount_due-v_paid;
 if v_balance<=0 then raise exception 'This obligation is already fully paid' using errcode='23514'; end if;
 if p_amount_paid>v_balance then raise exception 'Payment exceeds the outstanding balance' using errcode='23514'; end if;
 insert into public.aasa_payments(obligation_id,member_id,amount_paid,payment_method,transaction_reference,paid_at,recorded_by,request_id)
 values(p_obligation_id,v_obligation.member_id,p_amount_paid,p_payment_method,v_reference,coalesce(p_paid_at,now()),auth.uid(),p_request_id) returning id into v_payment_id;
 v_receipt_number:='AASA-RCP-'||to_char(coalesce(p_paid_at,now()) at time zone 'Africa/Lagos','YYYY')||'-'||lpad(nextval('public.aasa_receipt_number_seq')::text,7,'0');
 insert into public.aasa_receipts(payment_id,receipt_number,issued_by) values(v_payment_id,v_receipt_number,auth.uid()) returning aasa_receipts.id,aasa_receipts.qr_token into v_receipt_id,v_qr;
 v_paid:=v_paid+p_amount_paid; v_balance:=v_obligation.amount_due-v_paid;
 if v_balance=0 then update public.aasa_payment_obligations set status='settled',updated_at=now() where id=p_obligation_id; end if;
 insert into public.aasa_payment_audit_logs(event_type,target_type,target_id,actor_user_id,details)
 values('payment.recorded','payment',v_payment_id,auth.uid(),jsonb_build_object('obligation_id',p_obligation_id,'amount_paid',p_amount_paid,'payment_method',p_payment_method,'receipt_number',v_receipt_number,'remaining_balance',v_balance,'request_id',p_request_id));
 return query select v_payment_id,v_receipt_id,v_receipt_number,v_q,p_amount_paid,v_balance,case when v_balance=0 then 'paid' else 'partially_paid' end;
end;
$function$;
revoke all on function public.aasa_record_member_payment(uuid,numeric,text,text,timestamptz,uuid) from public,anon;
grant execute on function public.aasa_record_member_payment(uuid,numeric,text,text,timestamptz,uuid) to authenticated;
