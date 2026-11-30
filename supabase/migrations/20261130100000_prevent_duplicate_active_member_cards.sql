-- Prevent concurrent requests from issuing more than one active card per member.
-- Existing duplicate active cards are never deleted or silently changed: stop and require
-- an explicit, reviewed data-reconciliation decision before this constraint is installed.
do $$
begin
  if exists (
    select 1
    from public.aasa_member_cards
    where status = 'active'
    group by member_id
    having count(*) > 1
  ) then
    raise exception 'Cannot enforce one active AASA card per member: duplicate active-card records already exist. Reconcile them explicitly before retrying this migration.';
  end if;
end;
$$;

create unique index if not exists aasa_member_cards_one_active_per_member
  on public.aasa_member_cards (member_id)
  where status = 'active';

create or replace function public.aasa_issue_member_card(p_member_id uuid)
returns public.aasa_member_cards
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_member public.aasa_members;
  v_card public.aasa_member_cards;
  v_num text;
begin
  if auth.uid() is null or not public.aasa_has_permission('cards.issue') then
    raise exception 'Not authorised to issue membership cards'
      using errcode = '42501';
  end if;

  -- Serialize issuance attempts for the same member. The unique partial index above
  -- remains the final database-level guarantee, including callers outside this RPC.
  select m.*
    into v_member
  from public.aasa_members m
  where m.id = p_member_id
  for update;

  if not found
     or v_member.status <> 'active'
     or v_member.photo_path is null
     or length(btrim(v_member.photo_path)) = 0 then
    raise exception 'Only active members with a verified photograph may receive a card';
  end if;

  if exists (
    select 1
    from public.aasa_member_cards c
    where c.member_id = p_member_id
      and c.status = 'active'
  ) then
    raise exception 'This member already has an active card';
  end if;

  v_num := 'AASA-' || extract(year from now())::text || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  begin
    insert into public.aasa_member_cards(member_id, card_number, issued_by)
    values (p_member_id, v_num, auth.uid())
    returning * into v_card;
  exception
    when unique_violation then
      raise exception 'This member already has an active card'
        using errcode = '23505';
  end;

  insert into public.aasa_audit_log(actor_user_id, action_key, entity_type, entity_id, details)
  values (
    auth.uid(),
    'membership.card.issue',
    'aasa_member_cards',
    v_card.id::text,
    jsonb_build_object('member_id', p_member_id, 'card_number', v_num)
  );

  return v_card;
end;
$function$;

revoke all on function public.aasa_issue_member_card(uuid) from public, anon, authenticated;
grant execute on function public.aasa_issue_member_card(uuid) to authenticated;
