-- Guarda de una vez TODAS las series de un entreno (reemplaza las anteriores) en una sola operación:
-- o se guardan todas o no se guarda ninguna, así editar nunca deja un entreno a medias.
-- SECURITY INVOKER: se ejecuta con los permisos de la persona, así que la RLS manda.
create or replace function public.save_workout_sets(p_workout_id uuid, p_sets jsonb)
returns integer
language plpgsql
security invoker
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_n integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = 'WA403';
  end if;
  if not exists (select 1 from public.workouts w where w.id = p_workout_id and w.user_id = v_uid) then
    raise exception 'workout not found' using errcode = 'WA404';
  end if;
  if p_sets is null or jsonb_typeof(p_sets) <> 'array' or jsonb_array_length(p_sets) > 400 then
    raise exception 'invalid sets' using errcode = 'WA422';
  end if;

  delete from public.workout_sets where workout_id = p_workout_id and user_id = v_uid;

  insert into public.workout_sets (workout_id, user_id, exercise, exercise_pos, set_no, reps, weight_kg)
  select p_workout_id, v_uid, btrim(e.exercise), e.exercise_pos, e.set_no, e.reps, e.weight_kg
  from jsonb_to_recordset(p_sets) as e(exercise text, exercise_pos smallint, set_no smallint, reps smallint, weight_kg numeric);

  get diagnostics v_n = row_count;
  return v_n;
end;
$function$;

revoke all on function public.save_workout_sets(uuid, jsonb) from public, anon;
grant execute on function public.save_workout_sets(uuid, jsonb) to authenticated;
