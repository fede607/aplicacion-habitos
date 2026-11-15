-- Valoraciones públicas anónimas: sólo estrellas. Ni nombre, ni avatar, ni mensaje salen de la base de datos.
-- (El mensaje lo sigue viendo el staff en staff_reviews; el mes sustituye a la fecha exacta para no poder identificar a nadie.)
create or replace function public.public_reviews()
 returns table(name text, avatar_emoji text, avatar_color text, rating smallint, body text, created_at timestamp with time zone)
 language sql stable security definer set search_path to '' as $function$
  select 'Usuario de Year Arc'::text, null::text, '#64748b'::text, r.rating, ''::text, date_trunc('month', r.created_at)
  from public.reviews r
  where r.approved and r.allow_public and r.rating >= 4
  order by r.updated_at desc
  limit 50;
$function$;
