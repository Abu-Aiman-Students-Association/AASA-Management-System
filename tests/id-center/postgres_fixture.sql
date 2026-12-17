-- Disposable test schema only. Never points at AASA Production.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA auth;

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql STABLE
AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

CREATE TABLE public.aasa_members (
  id uuid PRIMARY KEY,
  status text NOT NULL,
  photo_path text
);

CREATE TABLE public.aasa_member_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.aasa_members(id),
  card_number text NOT NULL UNIQUE,
  qr_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked','expired')),
  issued_by uuid NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  revoked_by uuid,
  revoked_at timestamptz,
  CONSTRAINT aasa_member_cards_revocation_check
    CHECK (status <> 'revoked' OR (revoked_at IS NOT NULL AND revoked_by IS NOT NULL))
);

CREATE UNIQUE INDEX aasa_member_cards_one_active_per_member_uidx
ON public.aasa_member_cards(member_id)
WHERE status = 'active';

CREATE TABLE public.aasa_audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_user_id uuid,
  action_key text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  details jsonb
);

CREATE OR REPLACE FUNCTION public.aasa_has_permission(p_permission text)
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT coalesce(nullif(current_setting('aasa.test.can_issue', true), ''), 'true')::boolean
$$;

-- Function body copied from the live Production catalog on 2026-12-06.
CREATE OR REPLACE FUNCTION public.aasa_issue_member_card(p_member_id uuid)
RETURNS public.aasa_member_cards
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_card public.aasa_member_cards;
  v_num text;
begin
  if not public.aasa_has_permission('cards.issue') then
    raise exception 'Not authorised to issue membership cards';
  end if;
  if not exists (
    select 1 from public.aasa_members
    where id=p_member_id
      and status='active'
      and photo_path is not null
      and length(btrim(photo_path))>0
  ) then
    raise exception 'Only active members with a verified photograph may receive a card';
  end if;
  if exists (
    select 1 from public.aasa_member_cards
    where member_id=p_member_id and status='active'
  ) then
    raise exception 'This member already has an active card';
  end if;
  v_num := 'AASA-'||extract(year from now())::text||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
  insert into public.aasa_member_cards(member_id,card_number,issued_by)
  values(p_member_id,v_num,auth.uid())
  returning * into v_card;
  insert into public.aasa_audit_log(actor_user_id,action_key,entity_type,entity_id,details)
  values(auth.uid(),'membership.card.issue','aasa_member_cards',v_card.id::text,jsonb_build_object('member_id',p_member_id,'card_number',v_num));
  return v_card;
end;
$function$;

-- Revoke RPC body copied from the live migration source.
CREATE OR REPLACE FUNCTION public.aasa_revoke_member_card(p_card_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
begin
  if not public.aasa_has_permission('cards.revoke') then
    raise exception 'Not authorised to revoke membership cards';
  end if;
  update public.aasa_member_cards
  set status='revoked',revoked_by=auth.uid(),revoked_at=now()
  where id=p_card_id and status='active';
  if not found then
    raise exception 'Active card not found';
  end if;
  insert into public.aasa_audit_log(actor_user_id,action_key,entity_type,entity_id,details)
  values(auth.uid(),'membership.card.revoke','aasa_member_cards',p_card_id::text,'{"status":"revoked"}'::jsonb);
end;
$function$;

INSERT INTO public.aasa_members(id,status,photo_path) VALUES
('10000000-0000-0000-0000-000000000001','active','members/test-photo.jpg'),
('10000000-0000-0000-0000-000000000002','inactive','members/inactive.jpg'),
('10000000-0000-0000-0000-000000000003','active',NULL);
