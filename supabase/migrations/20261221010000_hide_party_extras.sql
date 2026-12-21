-- Preserve historical service references, but remove unoffered services from the current catalog.
update center.content set data = data || jsonb_build_object('hidden', true) where kind = 'extra';
