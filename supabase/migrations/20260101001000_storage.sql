do $$ begin
if to_regclass('storage.buckets') is not null then
insert into storage.buckets(id,name,public) values('center-media','center-media',false) on conflict(id) do nothing;
end if;
end $$;
