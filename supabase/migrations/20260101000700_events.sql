create table if not exists center.events (id text primary key, kind text not null check(kind in ('event','signup')),data jsonb not null check(data->>'id'=id and data->>'kind'=kind));
alter table center.events enable row level security;
revoke all on center.events from public;
create index if not exists events_kind on center.events (kind,(data->>'date'));
create index if not exists events_owner on center.events ((data->>'owner'));
create unique index if not exists single_seat on center.events ((data->>'event'),(data->>'email')) where kind='signup';
