-- Endurecimiento de seguridad (auditoría de 15 ataques típicos a apps hechas con IA).
-- Ninguna política RLS da acceso a "anon" en ninguna tabla: todo pasa por "authenticated".
-- Por eso "anon" no necesita ningún privilegio de tabla; los que tenía (herencia de los
-- privilegios por defecto de Supabase) no servían para nada vía API pero sí eran un riesgo
-- de "defensa en profundidad": TRUNCATE no pasa por RLS, así que si alguna vez se reutilizara
-- la clave anon en una conexión directa a Postgres, podría vaciar tablas.

-- 1) Quitar todos los privilegios de "anon" sobre tablas y secuencias de public.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

-- 2) "authenticated" sólo necesita exactamente lo que sus políticas RLS permiten.
--    TRUNCATE/TRIGGER/REFERENCES no los usa nunca la API (PostgREST/RPC) y en varias
--    tablas había además DELETE/INSERT/UPDATE de sobra sin política que los respalde.
revoke truncate, trigger, references on all tables in schema public from authenticated;

revoke all on public.activity_reactions from authenticated;
grant select, insert, delete on public.activity_reactions to authenticated;

revoke all on public.challenge_checkins from authenticated;
grant select on public.challenge_checkins to authenticated;

revoke all on public.duels from authenticated;
grant select on public.duels to authenticated;

revoke all on public.group_activity from authenticated;
grant select on public.group_activity to authenticated;

revoke all on public.habit_revisions from authenticated;
grant select on public.habit_revisions to authenticated;

revoke all on public.personal_challenges from authenticated;
grant select on public.personal_challenges to authenticated;

revoke all on public.rank_snapshots from authenticated;
grant select, insert, update on public.rank_snapshots to authenticated;

revoke all on public.subscriptions from authenticated;
grant select on public.subscriptions to authenticated;

revoke all on public.push_subscriptions from authenticated;
grant select, insert, delete on public.push_subscriptions to authenticated;

revoke all on public.training_profiles from authenticated;
grant select, insert, update, delete on public.training_profiles to authenticated;

revoke all on public.workout_sets from authenticated;
grant select, insert, update, delete on public.workout_sets to authenticated;

-- 3) Privilegios por defecto para tablas futuras creadas por el rol que ejecuta las
--    migraciones: nada de serie para anon/authenticated; cada migración que cree una
--    tabla debe seguir concediendo explícitamente lo que necesite (como ya se hace).
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;

-- 4) EXECUTE: quitar a "anon" las funciones que no hacen falta antes de iniciar sesión.
--    Las funciones de trigger (SECURITY DEFINER internas que sólo deben dispararse solas)
--    no necesitan EXECUTE directo: Postgres las invoca sin comprobar ese privilegio.
revoke execute on function
  private.activity_on_achievement(),
  private.activity_on_habit_log(),
  private.activity_on_join(),
  private.activity_on_rank_snapshot(),
  private.assert_full_access(uuid),
  private.limit_push_subscriptions(),
  private.log_marketing_consent(),
  private.record_habit_revision(),
  private.reviews_reset_approval(),
  private.reward_referral(uuid, uuid),
  private.set_reaction_group()
from anon, authenticated;

revoke execute on function
  private.add_bonus_days(uuid, integer),
  private.can_invite(uuid),
  private.editor_today(),
  private.free_pro_until(uuid),
  private.habit_applies(uuid, uuid),
  private.invite_only(),
  private.is_pro(uuid),
  private.is_pro_lifetime(uuid),
  private.is_staff(uuid),
  private.normalize_access_code(text),
  private.payments_open(),
  private.pro_trial_end(uuid),
  private.shares_habits(uuid),
  private.start_pro_trial()
from anon;

-- 5) Registro de auditoría append-only para eventos sensibles (sólo IDs, sin datos
--    personales). Nadie puede leerlo ni escribirlo salvo service_role: ni siquiera
--    el dueño de la fila puede borrar su propio rastro.
create table if not exists private.audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  event text not null,
  actor_id uuid,
  subject_id uuid,
  detail jsonb not null default '{}'::jsonb
);
alter table private.audit_log enable row level security;
revoke all on private.audit_log from anon, authenticated;

create or replace function public.log_security_event(p_event text, p_actor_id uuid, p_subject_id uuid, p_detail jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  insert into private.audit_log (event, actor_id, subject_id, detail)
  values (p_event, p_actor_id, p_subject_id, coalesce(p_detail, '{}'::jsonb));
end;
$$;
revoke all on function public.log_security_event(text, uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.log_security_event(text, uuid, uuid, jsonb) to service_role;

-- Trigger de auditoría: cambios de rol/estado sensibles en profiles y subscriptions.
create or replace function private.audit_sensitive_change()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if tg_table_name = 'profiles' and (old.can_create_groups is distinct from new.can_create_groups) then
    insert into private.audit_log (event, actor_id, subject_id, detail)
    values ('profiles.can_create_groups', auth.uid(), new.id, jsonb_build_object('from', old.can_create_groups, 'to', new.can_create_groups));
  elsif tg_table_name = 'subscriptions' then
    insert into private.audit_log (event, actor_id, subject_id, detail)
    values (
      case tg_op when 'INSERT' then 'subscriptions.insert' else 'subscriptions.update' end,
      auth.uid(), new.user_id,
      jsonb_build_object('status', new.status, 'provider', new.provider)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists audit_profiles_sensitive on public.profiles;
create trigger audit_profiles_sensitive
  after update on public.profiles
  for each row execute function private.audit_sensitive_change();

drop trigger if exists audit_subscriptions on public.subscriptions;
create trigger audit_subscriptions
  after insert or update on public.subscriptions
  for each row execute function private.audit_sensitive_change();

-- 6) start_challenge: cerrar la pequeña carrera que permitía superar el límite de 5
--    retos activos si llegaban dos peticiones a la vez.
create or replace function public.start_challenge(p_title text, p_emoji text, p_days integer)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then raise exception 'forbidden' using errcode = 'WA403'; end if;
  if p_days not in (7, 21, 30) then raise exception 'invalid days' using errcode = 'WA422'; end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 2 and 60 then raise exception 'invalid title' using errcode = 'WA422'; end if;
  perform pg_advisory_xact_lock(hashtextextended('start_challenge:' || v_uid::text, 0));
  if (select count(*) from public.personal_challenges where user_id = v_uid and completed_at is null and abandoned_at is null) >= 5 then
    raise exception 'too many challenges' using errcode = 'WA429';
  end if;
  perform private.check_rate_limit('challenge_start:' || v_uid::text, 20, interval '1 day');
  insert into public.personal_challenges (user_id, emoji, title, days, started_on)
  values (v_uid, left(coalesce(nullif(btrim(p_emoji), ''), '🎯'), 16), btrim(p_title), p_days, private.user_today(v_uid))
  returning id into v_id;
  return v_id;
end $function$;
