-- Series y repeticiones de cada entreno (registro serie a serie, como una app de gimnasio).
-- Es una tabla NUEVA: no cambia nada de `workouts` ni de lo que ya se guardaba (el texto libre sigue igual).
-- Privada: sólo la persona dueña la ve. El grupo no la ve nunca (no hay ninguna función que la comparta).
create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise text not null,
  exercise_pos smallint not null,
  set_no smallint not null,
  reps smallint not null,
  weight_kg numeric(5, 1),
  created_at timestamptz not null default now(),
  constraint workout_sets_exercise_len check (char_length(btrim(exercise)) between 1 and 60),
  constraint workout_sets_reps check (reps between 1 and 999),
  constraint workout_sets_weight check (weight_kg is null or (weight_kg >= 0 and weight_kg <= 999)),
  constraint workout_sets_pos check (exercise_pos between 0 and 39 and set_no between 1 and 40)
);
create index workout_sets_workout_idx on public.workout_sets (workout_id, exercise_pos, set_no);
create index workout_sets_user_idx on public.workout_sets (user_id, created_at desc);

alter table public.workout_sets enable row level security;

create policy workout_sets_select on public.workout_sets for select to authenticated
  using (user_id = (select auth.uid()));
create policy workout_sets_insert on public.workout_sets for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid()))
  );
create policy workout_sets_update on public.workout_sets for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy workout_sets_delete on public.workout_sets for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.workout_sets from public, anon;
grant select, insert, update, delete on public.workout_sets to authenticated;
