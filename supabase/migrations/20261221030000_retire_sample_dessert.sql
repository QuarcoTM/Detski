-- Keep order history and leave any replacement product in this slot untouched.
update center.restaurant
set data = (data - 'image') || '{"hidden":true}'::jsonb
where kind = 'item' and id = 'i8'
  and data->>'name' = 'Палачинка' and data->>'image' = '/menu8.webp';
