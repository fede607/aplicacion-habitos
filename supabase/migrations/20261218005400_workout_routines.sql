-- Rutinas de entreno propias (plantillas reutilizables). Tabla NUEVA, privada de cada persona:
-- no toca `workouts` ni `workout_sets`. Los ejercicios van en jsonb validado (nombre, series, reps objetivo).
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  type public.workout_type not null default 'gym',
  exercises jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint routines_name_len check (char_length(btrim(name)) between 1 and 40),
  constraint routines_exercises_shape check (
    jsonb_typeof(exercises) = 'array'
    and jsonb_array_length(exercises) <= 30
    and pg_column_size(exercises) <= 6000
  )
);
create index routines_user_idx on public.routines (user_id, created_at desc);

alter table public.routines enable row level security;
create policy routines_select on public.routines for select to authenticated using (user_id = (select auth.uid()));
create policy routines_insert on public.routines for insert to authenticated with check (user_id = (select auth.uid()));
create policy routines_update on public.routines for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy routines_delete on public.routines for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.routines from public, anon, authenticated;
grant select, delete on public.routines to authenticated;
grant insert (user_id, name, type, exercises) on public.routines to authenticated;
grant update (name, type, exercises, updated_at) on public.routines to authenticated;

-- Máximo 20 rutinas por persona (evita abuso de almacenamiento).
create or replace function private.limit_routines()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.routines r where r.user_id = new.user_id) >= 20 then
    raise exception 'routine limit' using errcode = 'WA422';
  end if;
  return new;
end $$;
revoke execute on function private.limit_routines() from public, anon, authenticated;
create trigger routines_limit before insert on public.routines for each row execute function private.limit_routines();
