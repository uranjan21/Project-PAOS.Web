/**
 * Settings shared with the phone app (`settings.kv`, migration 20261220180000_settings_sync.sql).
 * Only a few non-secret keys exist: `areas.enabled` (array of 'money'|'health'|'career'|'planner'),
 * `profile.name`, `theme` ('light'|'dark'|'system') and `workspace.config` (Workspace options). Last write wins on `updated_at` (epoch ms); the
 * server also refuses stale writes. The phone only syncs these when its cloud sync switch is on.
 */
import { observe, stampNow } from './stamps'
import { supabase } from './supabase'

export type SharedKey = 'areas.enabled' | 'profile.name' | 'theme' | 'workspace.config'
export const ALL_AREAS = ['money', 'health', 'career', 'planner'] as const
export type SharedArea = (typeof ALL_AREAS)[number]

export async function loadShared(): Promise<Partial<Record<SharedKey, unknown>>> {
  const { data, error } = await supabase.schema('settings').from('kv').select('key,value,deleted_at,updated_at')
  if (error) throw error
  observe(data)
  const out: Partial<Record<SharedKey, unknown>> = {}
  for (const r of data ?? []) if (r.deleted_at == null) out[r.key as SharedKey] = r.value
  return out
}

export async function saveShared(key: SharedKey, value: unknown): Promise<void> {
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) throw new Error('Sign in to save.')
  const at = stampNow()
  const { error } = await supabase
    .schema('settings')
    .from('kv')
    .upsert({ user_id: u.user.id, key, value, created_at: at, updated_at: at, deleted_at: null }, { onConflict: 'user_id,key' })
  if (error) throw error
}

/** Phone semantics: unset, malformed or empty means every area is on. */
export function parseAreas(v: unknown): SharedArea[] {
  const arr = Array.isArray(v) ? v : []
  const on = ALL_AREAS.filter(a => arr.includes(a))
  return on.length ? on : [...ALL_AREAS]
}
