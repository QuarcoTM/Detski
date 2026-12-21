create table if not exists center.journal (id text primary key, kind text not null check(kind in ('audit','limit','mail')),data jsonb not null check(data->>'id'=id and data->>'kind'=kind));
alter table center.journal enable row level security;
revoke all on center.journal from public;
create index if not exists journal_kind on center.journal (kind,(data->>'date'));
create index if not exists journal_owner on center.journal ((data->>'owner'));
