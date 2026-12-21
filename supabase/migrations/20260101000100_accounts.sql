create table if not exists center.accounts (id text primary key, kind text not null check(kind in ('user','staff','shift','session')),data jsonb not null check(data->>'id'=id and data->>'kind'=kind));
alter table center.accounts enable row level security;
revoke all on center.accounts from public;
create index if not exists accounts_kind on center.accounts (kind,(data->>'date'));
create index if not exists accounts_owner on center.accounts ((data->>'owner'));
create unique index if not exists one_email on center.accounts ((data->>'email')) where kind='user';
