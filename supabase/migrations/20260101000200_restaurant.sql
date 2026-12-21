create table if not exists center.restaurant (id text primary key, kind text not null check(kind in ('category','item','table','order')),data jsonb not null check(data->>'id'=id and data->>'kind'=kind));
alter table center.restaurant enable row level security;
revoke all on center.restaurant from public;
create index if not exists restaurant_kind on center.restaurant (kind,(data->>'date'));
create index if not exists restaurant_owner on center.restaurant ((data->>'owner'));
create unique index if not exists ticket_key on center.restaurant ((data->>'request')) where kind='order';
