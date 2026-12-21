create schema if not exists center;
revoke all on schema center from public;
create table if not exists center.content (id text primary key, kind text not null check(kind in ('site','zone','rate','package','extra','gallery','faq','legal','holiday','promo','settings')),data jsonb not null check(data->>'id'=id and data->>'kind'=kind));
alter table center.content enable row level security;
revoke all on center.content from public;
create index if not exists content_kind on center.content (kind,(data->>'date'));
create index if not exists content_owner on center.content ((data->>'owner'));
