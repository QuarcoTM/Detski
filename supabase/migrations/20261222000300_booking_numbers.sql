-- Only new bookings enter the DK series. Counter and booking commit together.
alter table center.version add column if not exists last_booking_number bigint not null default 0;

create unique index if not exists parties_booking_code
  on center.parties ((data->>'bookingCode')) where data ? 'bookingCode';

create or replace function center.assign_booking_code() returns trigger
language plpgsql set search_path='' as $$
declare
  assigned text;
  digits text;
begin
  -- INSERT ... ON CONFLICT runs BEFORE INSERT even when updating a booking.
  -- Existing legacy bookings must remain unnumbered on both paths.
  if tg_op = 'UPDATE' then
    assigned := old.data->>'bookingCode';
  else
    select data->>'bookingCode' into assigned from center.parties where id = new.id;
    if not found then
      update center.version set last_booking_number = last_booking_number + 1
        where singleton returning last_booking_number::text into strict digits;
      assigned := 'DK-' || lpad(digits, greatest(4, length(digits)), '0');
    end if;
  end if;
  new.data := new.data - 'bookingCode';
  if assigned is not null then
    new.data := new.data || jsonb_build_object('bookingCode', assigned);
  end if;
  return new;
end $$;

revoke all on function center.assign_booking_code() from public;
drop trigger if exists party_number on center.parties;
create trigger party_number before insert or update on center.parties
  for each row execute function center.assign_booking_code();

-- Update the original help text only if it has not been edited by the centre.
update center.content
set data=jsonb_set(data,'{text}',to_jsonb('Отворете личния линк от заявката или влезте в профила, от който сте резервирали. Изберете „Промени“ преди посочения срок. С кода DK и телефона можете да проверите статуса.'::text))
where kind='faq' and id='f2' and data->>'text'='Използвайте личния код за проследяване в раздел Рождени дни.';
