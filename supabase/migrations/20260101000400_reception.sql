create table if not exists center.reception (id text primary key, kind text not null check(kind in ('visit','card')),data jsonb not null check(data->>'id'=id and data->>'kind'=kind));
alter table center.reception enable row level security;
revoke all on center.reception from public;
create index if not exists reception_kind on center.reception (kind,(data->>'date'));
create index if not exists reception_owner on center.reception ((data->>'owner'));
create unique index if not exists one_card on center.reception ((data->>'card')) where kind='visit' and not (data ? 'end');
