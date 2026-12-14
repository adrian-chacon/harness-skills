// Harness check: the agent rules, the per-area guides and the specs are still healthy.
// Usage: node scripts/check-harness.mjs            exits 0 when clean, 1 when there are problems
//        node scripts/check-harness.mjs --areas    lists folders with code and no guide (never fails)
//        node scripts/check-harness.mjs --audit    prints measurements as JSON, with or without a harness (never fails)
//        --root <folder>                           checks another folder instead of the script's repo
// No dependencies: Node only. What it guards and why: AGENTS.md → "How this harness grows".
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const LIMITS = { agents: 120, claude: 30, rule: 60, spec: 350 }

// Extensions that count as code when looking for areas without a guide.
const CODE =
  /\.(?:[cm]?[jt]sx?|py|go|rs|rb|php|java|kt|swift|cs|c|cc|cpp|h|hpp|vue|svelte|astro|sql|ex|exs|dart|scala|css|scss|sass|less|html?|sh)$/
const IS_TEST = /(?:^|\/)(?:tests?|__tests__|spec|e2e)\/|[._](?:test|spec)\.[^/]+$|(?:^|\/)test_[^/]+$/
// Folders that group areas: the area is the subfolder (`src/billing/`), not the folder itself.
const CONTAINERS = new Set(['src', 'app', 'apps', 'packages', 'services', 'internal', 'cmd', 'lib', 'pkg', 'crates', 'modules']) // prettier-ignore
// Folders that are never a product area.
const NOT_AN_AREA = new Set(['docs', 'scripts', 'test', 'tests', '__tests__', 'spec', 'e2e', 'node_modules', 'vendor', 'dist', 'build', 'target', 'coverage', 'tmp', 'bin', 'examples']) // prettier-ignore
// Harness folders that may be cited while still empty.
const ALWAYS_VALID = ['.claude/rules/', 'docs/specs/', 'docs/pending/']
// "Nobody decided this yet" and "I read this off the code" markers, in English and Spanish,
// plus the synonyms people reach for instead. A spec marked current cannot carry them.
// How an invariant says it is checked, in English and Spanish.
const CHECKED = /\(enforced by [^)]+\)|\(not enforced\)|\(lo hace cumplir [^)]+\)|\(sin comprobaci[oó]n autom[aá]tica\)/i
const UNCONFIRMED =
  /\bTBD\b|\bto be decided\b|\bundecided\b|\(inferred\)|por decidir|sin decidir|sin definir|\(inferido\)/i

export function frontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)
  if (!m) return null
  const keys = {}
  let current = null
  const clean = (s) => s.trim().replace(/^["']|["']$/g, '')
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line)
    const item = /^\s+-\s*(.*?)\s*$/.exec(line)
    if (kv) {
      current = kv[1]
      const v = kv[2].trim()
      if (!v) keys[current] = []
      else if (/^\[.*\]$/.test(v)) keys[current] = v.slice(1, -1).split(',').map(clean).filter(Boolean) // prettier-ignore
      else keys[current] = clean(v)
    } else if (item && current && Array.isArray(keys[current])) keys[current].push(clean(item[1]))
  }
  return keys
}

// `a/{b,c}/d` → [`a/b/d`, `a/c/d`].
export function expandBraces(glob) {
  const m = /\{([^{}]+)\}/.exec(glob)
  if (!m) return [glob]
  return m[1]
    .split(',')
    .flatMap((op) => expandBraces(glob.slice(0, m.index) + op + glob.slice(m.index + m[0].length)))
}

export function globToRegex(glob) {
  let re = ''
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') (re += '(?:.*/)?'), (i += 2)
      else (re += '.*'), (i += 1)
    } else if (c === '*') re += '[^/]*'
    else if (c === '?') re += '[^/]'
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${re}$`)
}

const matching = (glob, files) => {
  const res = expandBraces(glob).map(globToRegex)
  return files.filter((f) => res.some((re) => re.test(f)))
}

// Repo files: tracked ones plus new ones that are not ignored. Without git, walks the folder.
function listFiles(root) {
  const r = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  if (r.status === 0)
    return r.stdout.split('\n').filter((f) => f && fs.existsSync(path.join(root, f)))
  const out = []
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      if (e.name === '.git' || e.name === 'node_modules') continue
      const rel = dir ? `${dir}/${e.name}` : e.name
      if (e.isDirectory()) walk(rel)
      else out.push(rel)
    }
  }
  walk('')
  return out
}

const ignored = (root, p) => spawnSync('git', ['check-ignore', '-q', p], { cwd: root }).status === 0

// Repo paths cited in backticks. Skips globs, placeholders, commands and URLs.
export function citedPaths(text, roots) {
  const paths = new Set()
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    let r = m[1].trim()
    if (/[*<>{}$\s]|\.\.\.|:\/\//.test(r) || r.startsWith('/') || r.startsWith('@')) continue
    r = r.replace(/[:#]\d[\d,-]*$/, '').replace(/[.,;]$/, '')
    const rootMd = /^[A-Z][A-Z0-9_.-]*\.md$/.test(r)
    if (rootMd || (r.includes('/') && roots.has(r.split('/')[0]))) paths.add(r)
  }
  return [...paths]
}

// Folders with code, grouped by area. Returns Map(area → files).
export function areasOf(files) {
  const byArea = new Map()
  for (const f of files) {
    if (!CODE.test(f) || IS_TEST.test(f)) continue
    const seg = f.split('/')
    if (seg.length < 2 || seg[0].startsWith('.') || NOT_AN_AREA.has(seg[0])) continue
    let area = `${seg[0]}/`
    if (CONTAINERS.has(seg[0])) {
      if (seg.length < 3) continue // loose file in the container folder: an entry point, not an area
      area = `${seg[0]}/${seg[1]}/`
    }
    if (!byArea.has(area)) byArea.set(area, [])
    byArea.get(area).push(f)
  }
  return byArea
}

// Folders with code that no guide covers. Returns [{ area, files }].
export function areasWithoutGuide(files, ruleGlobs, exempt) {
  const missing = []
  for (const [area, list] of areasOf(files)) {
    if (exempt.some((e) => area.startsWith(e.endsWith('/') ? e : `${e}/`))) continue
    if (ruleGlobs.some((g) => matching(g, list).length > 0)) continue
    missing.push({ area, files: list.length })
  }
  return missing.sort((a, b) => a.area.localeCompare(b.area))
}

// Root-level instruction files a harness replaces. A mention of one that was deleted is a dead pointer.
const REPLACED = /^(AGENT\.md|CLAUDE\.md|GEMINI\.md|\.cursorrules|\.windsurfrules)$/

export function check(root) {
  const problems = []
  const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')
  const exists = (rel) => fs.existsSync(path.join(root, rel))
  const lines = (text) => text.replace(/\n$/, '').split('\n').length
  const files = listFiles(root)

  // 1. A single source of rules.
  if (!exists('AGENTS.md'))
    return { problems: ['AGENTS.md: missing. This repo has no harness: set it up with the harness skill, or restore the file if it was deleted.'], missing: [] } // prettier-ignore
  const agents = read('AGENTS.md')
  if (lines(agents) > LIMITS.agents)
    problems.push(`AGENTS.md: ${lines(agents)} lines, limit ${LIMITS.agents}. Move whatever belongs to one area into its guide in .claude/rules/ or its spec.`) // prettier-ignore
  const claude = exists('CLAUDE.md') ? read('CLAUDE.md') : ''
  if (!/^@AGENTS\.md\s*$/.test(claude.split(/\r?\n/)[0] || ''))
    problems.push('CLAUDE.md: the first line must be "@AGENTS.md". Rules live in AGENTS.md; CLAUDE.md only imports them.') // prettier-ignore
  if (lines(claude) > LIMITS.claude)
    problems.push(`CLAUDE.md: ${lines(claude)} lines, limit ${LIMITS.claude}. A project rule goes in AGENTS.md, not here.`) // prettier-ignore
  for (const f of files)
    if (/\/(AGENTS|CLAUDE)\.md$/.test(f) && !/(^|\/)(\.claude\/skills|node_modules|vendor|docs\/archive)\//.test(f)) // prettier-ignore
      problems.push(`${f}: a copy of the rules outside the repo root. Delete it: rules live only in the root AGENTS.md.`) // prettier-ignore

  // 2. Area guides: with paths that exist, short, citing their spec and listed in AGENTS.md.
  const rules = files.filter((f) => /^\.claude\/rules\/[^/]+\.md$/.test(f))
  const ruleGlobs = []
  for (const rule of rules) {
    const text = read(rule)
    const fm = frontmatter(text)
    const globs = fm && Array.isArray(fm.paths) ? fm.paths : []
    if (!globs.length)
      problems.push(`${rule}: missing the "paths:" front matter with at least one glob. Without it the guide loads in every conversation.`) // prettier-ignore
    for (const glob of globs) {
      ruleGlobs.push(glob)
      if (!matching(glob, files).length)
        problems.push(`${rule}: the glob "${glob}" matches no file in the repo. Fix or remove it: the guide would never load.`) // prettier-ignore
    }
    if (lines(text) > LIMITS.rule)
      problems.push(`${rule}: ${lines(text)} lines, limit ${LIMITS.rule}. Keep the essentials and move the detail to the area spec.`) // prettier-ignore
    if (!agents.includes(rule))
      problems.push(`${rule}: not listed in the area guides table of AGENTS.md. Add it: agents that do not load guides by path read it from there.`) // prettier-ignore
    if (!/docs\/specs\/[A-Za-z0-9_-]+\.md/.test(text))
      problems.push(`${rule}: cites no spec in docs/specs/. An area's guide and spec are born together; create the spec and cite it.`) // prettier-ignore
  }
  for (const m of agents.matchAll(/\.claude\/rules\/[A-Za-z0-9_-]+\.md/g))
    if (!exists(m[0]))
      problems.push(`AGENTS.md: cites ${m[0]}, which does not exist. Create the guide or remove the row.`)

  // 3. Specs: with front matter, cited in AGENTS.md and honest about what is still open.
  const specs = files.filter((f) => /^docs\/specs\/[^/]+\.md$/.test(f))
  for (const base of ['docs/specs/product.md', 'docs/specs/architecture.md'])
    if (!exists(base))
      problems.push(`${base}: missing. Every repo has this spec, even when it is almost all "TBD".`)
  for (const spec of specs) {
    const text = read(spec)
    const fm = frontmatter(text) || {}
    for (const key of ['area', 'status', 'reviewed'])
      if (!fm[key] || fm[key].length === 0)
        problems.push(`${spec}: missing "${key}:" in the front matter (area, status, reviewed).`)
    if (fm.status && !['draft', 'current'].includes(fm.status))
      problems.push(`${spec}: "status: ${fm.status}" is not valid. Use "draft" (something is still undecided or unconfirmed) or "current".`) // prettier-ignore
    if (fm.status === 'current' && UNCONFIRMED.test(text.replace(/^---[\s\S]*?---/, '')))
      problems.push(`${spec}: marked "current" but it has undecided or inferred parts. Settle them with the owner or go back to "status: draft".`) // prettier-ignore
    if (fm.status === 'current') {
      const section = /^##\s+(?:Invariants|Invariantes)\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/im.exec(text)
      const loose = section ? section[1].split(/\r?\n/).filter((l) => /^\s*[-*]\s/.test(l) && !CHECKED.test(l) && !/none identified|ninguno identificado/i.test(l)) : [] // prettier-ignore
      if (loose.length)
        problems.push(`${spec}: marked "current" but ${loose.length} invariant(s) do not say how they are checked. End each with "(enforced by \`path\`)" or "(not enforced)", or go back to "status: draft".`) // prettier-ignore
    }
    if (lines(text) > LIMITS.spec)
      problems.push(`${spec}: ${lines(text)} lines, limit ${LIMITS.spec}. Split the spec or remove history.`) // prettier-ignore
    if (!agents.includes(spec))
      problems.push(`${spec}: not cited in AGENTS.md. Add it to the area guides table so someone reads it.`) // prettier-ignore
  }

  // 4. Harness documents: cited paths exist and are relative, and no rule is written twice.
  const roots = new Set(['docs', '.claude', 'scripts', ...files.map((f) => f.split('/')[0])])
  const seen = new Map()
  for (const doc of ['AGENTS.md', 'CLAUDE.md', ...rules, ...specs]) {
    if (!exists(doc)) continue
    const text = read(doc)
    if (/(?:\/Users\/|\/home\/|[A-Z]:\\)[^\s`]+/.test(text))
      problems.push(`${doc}: has an absolute path. Use paths relative to the repo root: every copy of the repo must read its own files.`) // prettier-ignore
    for (const p of citedPaths(text, roots)) {
      if (ALWAYS_VALID.includes(p) || exists(p) || ignored(root, p)) continue
      problems.push(`${doc}: cites "${p}", which does not exist. Fix the path or remove the mention.`)
    }
    if (doc.startsWith('docs/specs/')) continue
    for (const line of text.split(/\r?\n/)) {
      const n = line.trim().toLowerCase().replace(/\s+/g, ' ')
      if (!n.startsWith('- ') || n.length < 50) continue
      if (seen.has(n) && seen.get(n) !== doc)
        problems.push(`${doc}: repeats a rule already in ${seen.get(n)}: "${line.trim().slice(0, 70)}…". Keep it in one place.`) // prettier-ignore
      else seen.set(n, doc)
    }
  }

  // 5. Nobody still points at an instruction file that the harness replaced.
  const gone = spawnSync('git', ['log', '--diff-filter=D', '--name-only', '--format='], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }) // prettier-ignore
  const removed = [...new Set((gone.status === 0 ? gone.stdout : '').split('\n'))].filter((f) => REPLACED.test(f) && !exists(f)) // prettier-ignore
  if (removed.length) {
    const res = removed.map((f) => [f, new RegExp(`(^|[^A-Za-z0-9_./-])${f.replace(/[.]/g, '\\.')}(?![A-Za-z0-9_-])`)]) // prettier-ignore
    for (const f of files) {
      if (!(CODE.test(f) || /\.(md|mdx|txt|ya?ml|json|toml)$/.test(f)) || f.startsWith('docs/pending/')) continue
      let text = ''
      try {
        if (fs.statSync(path.join(root, f)).size > 500_000) continue
        text = read(f)
      } catch {
        continue
      }
      for (const [name, re] of res)
        if (re.test(text))
          problems.push(`${f}: mentions "${name}", an instruction file that was deleted. Repoint it to AGENTS.md, the area guide or the spec that holds that knowledge now.`) // prettier-ignore
    }
  }

  // 6. Every folder with code has a guide (or is exempt on purpose).
  const exempt = [...agents.matchAll(/<!--\s*harness:no-guide\s+([^>]*?)\s*-->/g)].flatMap((m) => m[1].split(/\s+/)) // prettier-ignore
  const missing = areasWithoutGuide(files, ruleGlobs, exempt)
  for (const { area, files: n } of missing)
    problems.push(`${area}: has code (${n} file(s)) and no guide covers it. Create its guide and spec in this same change, or declare it guide-less in AGENTS.md with "<!-- harness:no-guide ${area} -->".`) // prettier-ignore

  return { problems: [...new Set(problems)], missing }
}

// Commit subjects that read as a correction. A rough signal of rework, not a measure.
const FIX = /\b(fix(es|ed)?|bug|hotfix|revert|regression|arregl\w*|corrig\w*|correcci[oó]n)\b/i
const OTHER_RULES = /^(CLAUDE\.md|AGENT\.md|GEMINI\.md|\.cursorrules|\.windsurfrules|\.github\/copilot-instructions\.md|\.cursor\/rules\/.+)$/

// Measurements for the harness-audit skill. Works with or without a harness, with or without git.
export function audit(root) {
  const files = listFiles(root)
  const read = (rel) => {
    try {
      return fs.readFileSync(path.join(root, rel), 'utf8')
    } catch {
      return ''
    }
  }
  const lines = (text) => (text ? text.replace(/\n$/, '').split('\n').length : 0)
  const git = (args) => {
    const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    return r.status === 0 ? r.stdout : null
  }
  const hasGit = (git(['rev-parse', '--is-inside-work-tree']) || '').trim() === 'true'
  const commits = hasGit ? Number((git(['rev-list', '--count', 'HEAD']) || '0').trim()) : null
  const hasHarness = files.includes('AGENTS.md')
  const agents = read('AGENTS.md')
  const exempt = [...agents.matchAll(/<!--\s*harness:no-guide\s+([^>]*?)\s*-->/g)].flatMap((m) => m[1].split(/\s+/)) // prettier-ignore

  const rules = files
    .filter((f) => /^\.claude\/rules\/[^/]+\.md$/.test(f))
    .map((f) => {
      const text = read(f)
      const fm = frontmatter(text)
      const specs = [...new Set(text.match(/docs\/specs\/[A-Za-z0-9_-]+\.md/g) || [])]
      return { path: f, lines: lines(text), globs: fm && Array.isArray(fm.paths) ? fm.paths : [], specs }
    })
  const specInfo = (spec) => {
    if (!spec || !files.includes(spec)) return null
    const text = read(spec)
    const fm = frontmatter(text) || {}
    const body = text.replace(/^---[\s\S]*?---/, '')
    return {
      path: spec,
      lines: lines(text),
      status: fm.status || null,
      reviewed: typeof fm.reviewed === 'string' ? fm.reviewed : null,
      openMarkers: (body.match(new RegExp(UNCONFIRMED.source, 'gi')) || []).length,
    }
  }

  // Code files in the repo root are the whole product in a one-file app: the audit counts them as an area.
  const byArea = areasOf(files)
  const rootCode = files.filter((f) => !f.includes('/') && CODE.test(f) && !IS_TEST.test(f) && !/\.config\.|^\./.test(f)) // prettier-ignore
  if (rootCode.length) byArea.set('./', rootCode)

  const areas = []
  for (const [area, list] of byArea) {
    const codeLines = list.reduce((n, f) => n + lines(read(f)), 0)
    const guides = rules.filter((r) => r.globs.some((g) => matching(g, list).length > 0))
    const areaSpecs = [...new Set(guides.flatMap((r) => r.specs))].map(specInfo).filter(Boolean)
    const docLines = guides.reduce((n, r) => n + r.lines, 0) + areaSpecs.reduce((n, s) => n + s.lines, 0)
    const oldestReview = areaSpecs.map((s) => s.reviewed).filter(Boolean).sort()[0] || null
    const entry = {
      area,
      codeFiles: list.length,
      codeLines,
      declaredNoGuide: exempt.some((e) => area.startsWith(e.endsWith('/') ? e : `${e}/`)),
      guides: guides.map((r) => ({ path: r.path, lines: r.lines })),
      specs: areaSpecs,
      // Lines an agent reads to learn the area: its documents if they exist, otherwise all of its code.
      linesToLearn: guides.length ? docLines : codeLines,
      history: null,
    }
    if (hasGit && commits > 0) {
      const log = (git(['log', '--format=%cs%x09%s', '--', ...(area === './' ? list : [area])]) || '').split('\n').filter(Boolean) // prettier-ignore
      const since = oldestReview ? log.filter((l) => l.slice(0, 10) > oldestReview) : null
      entry.history = {
        commits: log.length,
        lastChange: log.length ? log[0].slice(0, 10) : null,
        correctionCommits: log.filter((l) => FIX.test(l.slice(11))).length,
        commitsSinceSpecReview: since ? since.length : null,
      }
    }
    areas.push(entry)
  }
  areas.sort((a, b) => a.area.localeCompare(b.area))

  const specs = files.filter((f) => /^docs\/specs\/[^/]+\.md$/.test(f)).map(specInfo)
  return {
    root: path.basename(root),
    hasHarness,
    git: hasGit ? { commits } : null,
    alwaysLoaded: { 'AGENTS.md': lines(agents), 'CLAUDE.md': lines(read('CLAUDE.md')) },
    otherInstructionFiles: files.filter((f) => OTHER_RULES.test(f) && !(hasHarness && f === 'CLAUDE.md')),
    checkProblems: hasHarness ? check(root).problems : null,
    specs: {
      total: specs.length,
      draft: specs.filter((s) => s.status === 'draft').length,
      current: specs.filter((s) => s.status === 'current').length,
      openMarkers: specs.reduce((n, s) => n + s.openMarkers, 0),
    },
    totals: {
      areas: areas.length,
      areasWithoutGuide: areas.filter((a) => !a.guides.length && !a.declaredNoGuide).length,
      codeLines: areas.reduce((n, a) => n + a.codeLines, 0),
      codeLinesWithoutGuide: areas.filter((a) => !a.guides.length && !a.declaredNoGuide).reduce((n, a) => n + a.codeLines, 0),
    },
    areas,
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const i = args.indexOf('--root')
  const root = path.resolve(i >= 0 ? args[i + 1] : path.join(path.dirname(fileURLToPath(import.meta.url)), '..')) // prettier-ignore
  if (args.includes('--audit')) {
    console.log(JSON.stringify(audit(root), null, 2))
    process.exit(0)
  }
  if (args.includes('--areas')) {
    const files = listFiles(root)
    const globs = files
      .filter((f) => /^\.claude\/rules\/[^/]+\.md$/.test(f))
      .flatMap((f) => (frontmatter(fs.readFileSync(path.join(root, f), 'utf8')) || {}).paths || [])
    for (const a of areasWithoutGuide(files, globs, [])) console.log(`${a.area}\t${a.files} code file(s)`)
    process.exit(0)
  }
  const { problems } = check(root)
  for (const p of problems) console.error(p)
  console.log(`check-harness: ${problems.length} problem(s)`)
  process.exit(problems.length ? 1 : 0)
}
