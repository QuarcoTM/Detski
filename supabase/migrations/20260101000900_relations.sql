alter table center.parties add column if not exists customer text generated always as (data->>'owner') stored references center.accounts(id);
alter table center.reception add column if not exists pass text generated always as (case when kind='visit' then data->>'card' end) stored references center.reception(id);
alter table center.warehouse add column if not exists product text generated always as (data->>'item') stored references center.restaurant(id);
alter table center.events add column if not exists workshop text generated always as (data->>'event') stored references center.events(id);
create index if not exists stock_product on center.warehouse(product);
create index if not exists workshop_signup on center.events(workshop);
create index if not exists customer_booking on center.parties(customer);
create index if not exists pass_visit on center.reception(pass);
do $$ declare t text;
begin
for t in select tablename from pg_tables where schemaname='center' loop
execute format('drop policy if exists server_only on center.%I',t);
execute format('create policy server_only on center.%I for all to %I using (true) with check (true)',t,current_user);
end loop;
end $$;
