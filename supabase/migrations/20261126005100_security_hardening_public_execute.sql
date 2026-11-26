-- Corrección: la migración anterior revocó EXECUTE de anon/authenticated, pero Postgres
-- concede EXECUTE a PUBLIC por defecto al crear una función, y ese grant a PUBLIC no se
-- quita revocando sólo de un rol concreto. Resultado comprobado: "anon" seguía pudiendo
-- ejecutar private.is_staff() y el resto de la lista pese al REVOKE anterior.
-- Aquí se revoca de PUBLIC (que sí corta el acceso heredado) y se vuelve a conceder a
-- "authenticated" sólo lo que de verdad usan las políticas RLS (comprobado contra
-- pg_policies: ninguna otra función de esta lista aparece en una política ni se llama
-- por RPC directo desde el cliente).

revoke execute on function
  private.activity_on_achievement(),
  private.activity_on_habit_log(),
  private.activity_on_join(),
  private.activity_on_rank_snapshot(),
  private.assert_full_access(uuid),
  private.audit_sensitive_change(),
  private.limit_push_subscriptions(),
  private.log_marketing_consent(),
  private.record_habit_revision(),
  private.reviews_reset_approval(),
  private.reward_referral(uuid, uuid),
  private.set_reaction_group(),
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
from public;

-- Las que sí necesita "authenticated" porque las usan directamente las políticas RLS.
grant execute on function
  private.shares_group_with(uuid),
  private.is_group_member(uuid),
  private.is_group_admin(uuid),
  private.can_view_member_habits(uuid, uuid),
  private.user_today(uuid),
  private.log_edit_window_days()
to authenticated;
