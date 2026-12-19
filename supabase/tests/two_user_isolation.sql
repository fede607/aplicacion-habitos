-- Prueba de aislamiento entre dos usuarios (no deja datos: termina con una excepción que revierte todo).
-- Ejecutar con el rol de servicio / SQL editor. Sustituye A y B por dos usuarios SIN grupo en común
-- (primera parte) o del mismo grupo con B sin compartir (segunda parte). Resultado esperado: todo 0 / denied.
do $$
declare a uuid := '00000000-0000-0000-0000-00000000000a'; b uuid := '00000000-0000-0000-0000-00000000000b';
 r text := ''; n bigint; t text;
 tabs text[] := array['habit_logs','workouts','workout_sets','routines','daily_entries','training_profiles','user_settings','subscriptions','reviews','push_subscriptions','personal_challenges','user_achievements','rank_snapshots'];
begin
 perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
 set local role authenticated;
 foreach t in array tabs loop
   execute format('select count(*) from public.%I where user_id=%L', t, b) into n;
   r := r || t || '=' || n || ' ';
 end loop;
 begin perform public.staff_metrics(); r := r || 'staff=ALLOWED '; exception when others then r := r || 'staff=denied '; end;
 begin insert into public.routines(user_id,name,type,exercises) values (b,'x','gym','[]'); r := r || 'insert_as_other=ALLOWED '; exception when others then r := r || 'insert_as_other=denied '; end;
 raise exception 'RESULT (todo debe ser 0 / denied): %', r;
end $$;
