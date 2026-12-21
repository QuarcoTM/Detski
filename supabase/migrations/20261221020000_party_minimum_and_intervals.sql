-- Existing settings are migrated once. Preserve subsequent edits on local restarts.
update center.content
set data = data || '{"minKids":5,"prep":0,"clean":0}'::jsonb
where id='settings' and kind='settings' and not (data ? 'minKids');

-- Staff may record smaller groups by phone. The API checks staff access.
-- Changing status or cancelling an existing booking remains possible.
create or replace function center.check_party_minimum() returns trigger
language plpgsql set search_path='' as $$
declare minimum int;
begin
  if new.data->>'status' in ('Отказана','Приключена') or new.data->'byPhone' = 'true'::jsonb then return new; end if;
  if tg_op='UPDATE' and new.data->>'request' is not distinct from old.data->>'request'
    and new.data->>'kids' is not distinct from old.data->>'kids'
    and new.data->>'byPhone' is not distinct from old.data->>'byPhone' then return new; end if;
  select (data->>'minKids')::int into strict minimum from center.content where id='settings';
  if coalesce((new.data->>'kids')::int,0) < coalesce(minimum,5) then
    raise exception 'party_minimum';
  end if;
  return new;
end $$;
drop trigger if exists party_minimum_guard on center.parties;
create trigger party_minimum_guard before insert or update on center.parties
for each row execute function center.check_party_minimum();
