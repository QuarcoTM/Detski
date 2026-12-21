create table if not exists center.warehouse (id text primary key, kind text not null check(kind in ('stock','movement','recipe','supplier')),data jsonb not null check(data->>'id'=id and data->>'kind'=kind));
alter table center.warehouse enable row level security;
revoke all on center.warehouse from public;
create index if not exists warehouse_kind on center.warehouse (kind,(data->>'date'));
create index if not exists warehouse_owner on center.warehouse ((data->>'owner'));
