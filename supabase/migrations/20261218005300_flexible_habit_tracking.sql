-- =============================================================================
-- Fase A: hábitos flexibles (hecho/no hecho, duración en minutos, cantidad).
-- Aditiva y retrocompatible: todos los hábitos y registros existentes quedan
-- como 'check' (hecho / no hecho) sin tocar sus datos. `status` sigue siendo la
-- fuente de verdad de rachas, rango y estadísticas; `value` sólo la acompaña.
-- =============================================================================
alter table public.habits
  add column if not exists tracking_type text not null default 'check',
  add column if not exists target_value numeric(10, 2),
  add column if not exists unit text not null default '';

alter table public.habits drop constraint if exists habits_tracking_chk;
alter table public.habits add constraint habits_tracking_chk check (
  tracking_type in ('check', 'duration', 'count')
  and char_length(unit) <= 20
  and (
    (tracking_type = 'check' and target_value is null)
    or (tracking_type <> 'check' and target_value is not null and target_value > 0 and target_value <= 100000)
  )
);

alter table public.habit_logs add column if not exists value numeric(10, 2);
alter table public.habit_logs drop constraint if exists habit_logs_value_chk;
alter table public.habit_logs add constraint habit_logs_value_chk check (value is null or (value >= 0 and value <= 100000));

-- El cliente sólo escribe estas columnas (mismo modelo de permisos por columna).
grant insert (tracking_type, target_value, unit) on public.habits to authenticated;
grant update (tracking_type, target_value, unit) on public.habits to authenticated;
grant insert (value) on public.habit_logs to authenticated;
grant update (value) on public.habit_logs to authenticated;

-- Registrar progreso numérico. SECURITY INVOKER: RLS y triggers de validación
-- (ventana de edición, hábito activo, group_id derivado) se aplican igual.
-- status se deriva en servidor: hecho si value >= objetivo; si no, "no hecho aún".
create or replace function public.set_habit_progress(p_habit_id uuid, p_date date, p_value numeric)
returns public.habit_logs
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_type text;
  v_target numeric;
  v_row public.habit_logs;
begin
  if p_value is null then
    delete from public.habit_logs where user_id = auth.uid() and habit_id = p_habit_id and log_date = p_date;
    return null;
  end if;
  if p_value < 0 or p_value > 100000 then
    raise exception 'invalid value' using errcode = 'WA422';
  end if;

  select h.tracking_type, h.target_value into v_type, v_target from public.habits h where h.id = p_habit_id;
  if not found or v_type = 'check' then
    raise exception 'habit is not numeric' using errcode = 'WA422';
  end if;

  insert into public.habit_logs (user_id, habit_id, log_date, status, value)
  values (auth.uid(), p_habit_id, p_date, (case when p_value >= v_target then 'done' else 'missed' end)::public.habit_log_status, p_value)
  on conflict (user_id, habit_id, log_date) do update set status = excluded.status, value = excluded.value
  returning * into v_row;
  return v_row;
end;
$$;

revoke execute on function public.set_habit_progress(uuid, date, numeric) from public, anon;
grant execute on function public.set_habit_progress(uuid, date, numeric) to authenticated;

-- «No aplica» no debe arrastrar un valor antiguo.
create or replace function public.set_habit_status(p_habit_id uuid, p_date date, p_status public.habit_log_status)
returns public.habit_logs
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_row public.habit_logs;
begin
  if p_status is null then
    delete from public.habit_logs
    where user_id = auth.uid() and habit_id = p_habit_id and log_date = p_date;
    return null;
  end if;

  insert into public.habit_logs (user_id, habit_id, log_date, status)
  values (auth.uid(), p_habit_id, p_date, p_status)
  on conflict (user_id, habit_id, log_date) do update
    set status = excluded.status,
        value = case when excluded.status = 'skipped' then null else public.habit_logs.value end
  returning * into v_row;
  return v_row;
end;
$$;
