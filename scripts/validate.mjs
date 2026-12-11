// Validates the skills in this repo before publishing. Usage: node scripts/validate.mjs
// Checks the portable SKILL.md format, that every cited asset exists, and that shared assets match.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills')
const PORTABLE = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'])
const problems = []

for (const dir of fs.readdirSync(root).filter((d) => fs.statSync(path.join(root, d)).isDirectory())) {
  const file = path.join(root, dir, 'SKILL.md')
  if (!fs.existsSync(file)) { problems.push(`${dir}: no SKILL.md`); continue } // prettier-ignore
  const text = fs.readFileSync(file, 'utf8')
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)
  if (!fm) { problems.push(`${dir}: no front matter`); continue } // prettier-ignore
  const keys = [...fm[1].matchAll(/^([A-Za-z-]+):/gm)].map((m) => m[1])
  for (const k of keys) if (!PORTABLE.has(k)) problems.push(`${dir}: front-matter key "${k}" is not portable`)
  const name = (/^name:\s*(.+)$/m.exec(fm[1]) || [])[1]?.trim()
  const desc = (/^description:\s*"?(.*?)"?\s*$/m.exec(fm[1]) || [])[1] || ''
  if (name !== dir) problems.push(`${dir}: name "${name}" differs from its folder`)
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name || '') || (name || '').length > 64) problems.push(`${dir}: invalid name`)
  if (!desc || desc.length > 1024) problems.push(`${dir}: description is empty or over 1024 characters (${desc.length})`)
  const lines = text.split('\n').length
  if (lines > 500) problems.push(`${dir}: SKILL.md has ${lines} lines, limit 500`)
  if (/~\/|\/Users\/|\/home\/|\$ARGUMENTS/.test(text)) problems.push(`${dir}: SKILL.md has a fixed home path or a tool-specific variable`)
  for (const m of text.matchAll(/`((?:assets|scripts|references)\/[^`\s]+)`/g))
    if (fs.existsSync(path.join(root, dir, m[1].split('/')[0])) && !fs.existsSync(path.join(root, dir, m[1]))) problems.push(`${dir}: cites ${m[1]}, which is not in the skill`)
}

// Templates and scripts shipped by more than one skill must stay identical.
const seen = new Map()
for (const dir of fs.readdirSync(root)) {
  for (const sub of ['assets', 'scripts']) {
    const folder = path.join(root, dir, sub)
    if (!fs.existsSync(folder)) continue
    for (const f of fs.readdirSync(folder)) {
      const body = fs.readFileSync(path.join(folder, f), 'utf8')
      const key = `${sub}/${f}`
      if (seen.has(key) && seen.get(key).body !== body) problems.push(`${key} differs between ${seen.get(key).dir} and ${dir}`)
      else seen.set(key, { dir, body })
    }
  }
}

// The plugin manifest and every skill carry the same version.
const manifest = path.join(root, '..', '.claude-plugin', 'plugin.json')
if (fs.existsSync(manifest)) {
  const version = JSON.parse(fs.readFileSync(manifest, 'utf8')).version
  for (const dir of fs.readdirSync(root)) {
    const file = path.join(root, dir, 'SKILL.md')
    if (!fs.existsSync(file)) continue
    const v = (/^\s+version:\s*"([^"]+)"/m.exec(fs.readFileSync(file, 'utf8')) || [])[1]
    if (v !== version) problems.push(`${dir}: version ${v} differs from plugin.json (${version})`)
  }
}

for (const p of problems) console.error(p)
console.log(`validate: ${problems.length} problem(s)`)
process.exit(problems.length ? 1 : 0)
