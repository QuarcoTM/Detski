create table if not exists center.finance (id text primary key, kind text not null check(kind in ('income','expense')),data jsonb not null check(data->>'id'=id and data->>'kind'=kind));
alter table center.finance enable row level security;
revoke all on center.finance from public;
create index if not exists finance_kind on center.finance (kind,(data->>'date'));
create index if not exists finance_owner on center.finance ((data->>'owner'));
