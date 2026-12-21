-- Serialize remote transactions without giving an HTTP client a SQL interface.
create table if not exists center.version (
  singleton boolean primary key default true check(singleton),
  revision bigint not null default 0
);
revoke all on center.version from public;
alter table center.version enable row level security;
drop policy if exists deny_direct_clients on center.version;
create policy deny_direct_clients on center.version as restrictive for all to public using (false) with check (false);
insert into center.version(singleton) values(true) on conflict do nothing;
create or replace function center.touch_revision() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_table_name='journal' and coalesce(new.kind,old.kind)='limit' then return null; end if;
  update center.version set revision=revision+1 where singleton;
  return null;
end $$;
do $$ declare t text;
begin
foreach t in array array['content','accounts','restaurant','parties','reception','warehouse','finance','events','journal'] loop
  execute format('drop trigger if exists revision_change on center.%I',t);
  execute format('create trigger revision_change after insert or update or delete on center.%I for each row execute function center.touch_revision()',t);
end loop;
end $$;
