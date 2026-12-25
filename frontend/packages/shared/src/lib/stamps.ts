/**
 * Times for `updated_at`. The newest one wins and the server silently ignores an older write, so a computer whose
 * clock runs behind the phone's would lose its edits and deletes. A stamp is therefore always later than every
 * record seen so far (AppShell feeds `observe` with whatever loads).
 */
let newest = 0

export function observe(rows: unknown): void {
  for (const r of Array.isArray(rows) ? rows : [rows]) {
    const at = Number((r as { updated_at?: unknown } | null | undefined)?.updated_at)
    if (at > newest) newest = at
  }
}

export const stampNow = () => Math.max(Date.now(), newest + 1)
