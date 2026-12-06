// Powerflow versions are YYYY-WEEK-BUILD (see scripts/bump-version.mjs).
// Files store them as dotted semver, 2026.49.1; people see 2026-49-1.
export function displayVersion(version: string): string {
  const m = /^(\d{4})\.(\d{1,2})\.(\d+)$/.exec(version)
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3]}` : version
}
