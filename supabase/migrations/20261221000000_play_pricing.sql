-- Update existing catalogs without altering historical bookings or active visits.
update center.content
set data = data || jsonb_build_object('price', 2, 'fee', 0)
where kind = 'rate';
update center.content
set data = data || jsonb_build_object('discount', 0)
where kind = 'settings';
update center.content
set data = data || jsonb_build_object('hidden', true)
where kind = 'package';
update center.content
set data = data || jsonb_build_object('name', 'Достъп до зоните за игра', 'price', 0, 'child', 2, 'fee', 0)
where kind = 'package' and id = 'p0';
update center.restaurant
set data = (data - 'image') || jsonb_build_object('name', 'Детско меню с мини пица', 'text', 'Мини пица с моцарела, сок и плод', 'size', '1 комплект', 'allergy', 'Предстои потвърждение според рецептата')
where kind = 'item' and id = 'i4' and data->>'name' = 'Мини пица';
insert into center.restaurant (id,kind,data)
select x->>'id','item',x
from jsonb_array_elements($menus$[
  {"id":"i12","kind":"item","name":"Детско меню с хапки","category":"c4","kids":true,"price":6.5,"size":"1 комплект","text":"Пилешки хапки, картофки, сок","allergy":"Предстои потвърждение според рецептата"},
  {"id":"i13","kind":"item","name":"Детско меню със сандвич","category":"c4","kids":true,"price":5.5,"size":"1 комплект","text":"Топъл сандвич с кашкавал, плод и сок","allergy":"Предстои потвърждение според рецептата"},
  {"id":"i14","kind":"item","name":"Детско меню с паста","category":"c4","kids":true,"price":6,"size":"1 комплект","text":"Паста с доматен сос, плод и сок","allergy":"Предстои потвърждение според рецептата"}
]$menus$::jsonb) x
where exists (select 1 from center.restaurant where kind='category' and id='c4')
on conflict (id) do nothing;
