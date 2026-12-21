create table if not exists center.parties (id text primary key, kind text not null check(kind in ('booking')),data jsonb not null check(data->>'id'=id and data->>'kind'=kind));
alter table center.parties enable row level security;
revoke all on center.parties from public;
create index if not exists parties_kind on center.parties (kind,(data->>'date'));
create index if not exists parties_owner on center.parties ((data->>'owner'));
create or replace function center.availability() returns trigger language plpgsql set search_path='' as $$
declare s jsonb; b jsonb=new.data; n int; places int; desks int; exclusive boolean; m int;
begin
 if b->>'status' in ('Отказана','Приключена') then return new; end if;
 select data into strict s from center.content where id='settings' for update;
 if (b->>'finish')::int <= (b->>'begin')::int or (b->>'seats')::int<1 or (b->>'tables')::int<1 then raise exception 'capacity'; end if;
 for m in select (b->>'begin')::int union select (data->>'begin')::int from center.parties where data->>'date'=b->>'date' and (data->>'begin')::int between (b->>'begin')::int and (b->>'finish')::int-1 loop
 select count(*),coalesce(sum((data->>'seats')::int),0),coalesce(sum((data->>'tables')::int),0),bool_or((data->>'private')::boolean)
 into n,places,desks,exclusive from center.parties where id<>new.id and data->>'date'=b->>'date' and data->>'status' not in ('Отказана','Приключена') and (data->>'begin')::int<=m and (data->>'finish')::int>m;
 if n>=(s->>'parallel')::int or exclusive or (n>0 and (b->>'private')::boolean) or desks+(b->>'tables')::int>(s->>'tables')::int or places+(b->>'seats')::int>(s->>'capacity')::int-(case when (b->>'private')::boolean then 0 else (s->>'reserve')::int end) then raise exception 'capacity'; end if;
 end loop;
 return new;
end $$;
drop trigger if exists booking_guard on center.parties;
create trigger booking_guard before insert or update on center.parties for each row execute function center.availability();
create unique index if not exists request_key on center.parties ((data->>'request'));
