#!/usr/bin/env node
// Bumps Powerflow to the next YYYY-WEEK-BUILD version.
//
//   YYYY   ISO week-numbering year
//   WEEK   ISO week, 1–53
//   BUILD  build within that week; restarts at 1 each new week
//
// Cargo, Tauri and macOS bundle versions must be dot-separated numbers, so
// the files store 2026.49.1 and the app shows it as 2026-49-1 (week padded to
// two digits). Release tags use the display form: v2026-49-1.
//
// Usage: pnpm bump            next build this week, or build 1 of a new week
//        pnpm bump --dry-run  print the next version without writing

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dryRun = process.argv.includes('--dry-run')

function isoWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day) // the Thursday of this ISO week
  const year = d.getUTCFullYear()
  const week = Math.ceil(((d - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7)
  return { year, week }
}

const read = path => readFileSync(join(root, path), 'utf8')
const current = JSON.parse(read('package.json')).version
const [y, w, b] = current.split('.').map(Number)
const { year, week } = isoWeek(new Date())
const build = y === year && w === week && Number.isInteger(b) ? b + 1 : 1
const next = `${year}.${week}.${build}`
const display = `${year}-${String(week).padStart(2, '0')}-${build}`

console.log(`${current} -> ${next} (shown as ${display}, tag v${display})`)
if (dryRun)
  process.exit(0)

function replaceOnce(path, pattern, replacement) {
  const before = read(path)
  const after = before.replace(pattern, replacement)
  if (after === before)
    throw new Error(`version not found in ${path}`)
  writeFileSync(join(root, path), after)
}

replaceOnce('package.json', /("version":\s*")[^"]+(")/, `$1${next}$2`)
replaceOnce('src-tauri/tauri.conf.json', /("version":\s*")[^"]+(")/, `$1${next}$2`)
for (const manifest of ['src-tauri/Cargo.toml', 'crates/tpower/Cargo.toml'])
  replaceOnce(manifest, /^(version\s*=\s*")[^"]+(")/m, `$1${next}$2`)

// Refresh the workspace's own entries in Cargo.lock without touching dependencies.
execFileSync('cargo', ['update', '--workspace', '--offline'], { cwd: root, stdio: 'inherit' })
