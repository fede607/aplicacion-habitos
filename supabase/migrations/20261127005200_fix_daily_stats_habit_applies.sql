-- Corrige una regresión real de la migración de endurecimiento anterior:
-- public.daily_stats es SECURITY INVOKER (corre como "authenticated") y llama
-- directamente a private.habit_applies(owner_id, user_id). Al revocar EXECUTE de
-- PUBLIC sobre esa función sin volver a concedérselo a "authenticated", daily_stats
-- empezó a fallar con "permiso denegado" para todo el mundo: los colores verde/
-- amarillo/rojo del calendario y de la línea del año dejaron de verse (los hábitos
-- marcados seguían bien porque esos vienen de una tabla normal, no de esta función).
grant execute on function private.habit_applies(uuid, uuid) to authenticated;
