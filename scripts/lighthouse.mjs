#!/usr/bin/env node
// Lighthouse against vite preview (:4173). Usage:
//   node scripts/lighthouse.mjs [--runs=2] [--build] [--port=4173] [--only=mobile|desktop]
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { launch } from 'chrome-launcher'
import lighthouse from 'lighthouse'
import { chromium } from '@playwright/test'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = path.join(ROOT, 'reports', 'lighthouse')
const isWindows = process.platform === 'win32'

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value] = arg.replace(/^--/, '').split('=')
    return [key, value ?? true]
  }),
)

const PORT = Number(args.port ?? 4173)
const BASE_URL = `http://localhost:${PORT}`
const RUNS = Math.min(3, Math.max(1, Number(args.runs ?? 1) || 1))
const MODES = args.only ? [String(args.only)] : ['mobile', 'desktop']
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']

/* ------------------------------ helpers -------------------------------- */

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { cwd: ROOT, stdio: 'inherit', shell: isWindows })
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${commandArgs.join(' ')} exited with ${code}`))))
    child.on('error', reject)
  })
}

async function isUp(url) {
  try {
    const response = await fetch(url)
    return response.ok
  } catch {
    return false
  }
}

async function waitFor(url, timeoutMs = 60_000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    if (await isUp(url)) return
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`Timed out waiting for ${url}`)
}

async function ensurePreview() {
  if (await isUp(BASE_URL)) {
    console.log(`Using the server already running on ${BASE_URL}`)
    return () => {}
  }

  if (args.build || !existsSync(path.join(ROOT, 'dist', 'index.html'))) {
    console.log('Building the app (npm run build)...')
    await run('npm', ['run', 'build'])
  }

  console.log(`Starting vite preview on ${BASE_URL}...`)
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: 'ignore',
    shell: isWindows,
  })
  await waitFor(BASE_URL)

  return () => {
    if (isWindows && server.pid) spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' })
    else server.kill('SIGTERM')
  }
}

// MSW needs a real browser — grab the first NFT detail path from home
async function discoverNftPath() {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.goto(BASE_URL, { waitUntil: 'networkidle' })
    const href = await page.locator('a[href^="/nfts/"]').first().getAttribute('href', { timeout: 20_000 })
    if (!href) throw new Error('No NFT link found on the home page')
    return href
  } finally {
    await browser.close()
  }
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/* ------------------------------- main ---------------------------------- */

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  const stop = await ensurePreview()
  let chrome
  const summary = []

  try {
    const nftPath = await discoverNftPath()
    const pages = [
      { name: 'home', path: '/' },
      { name: 'nft-detail', path: nftPath },
    ]
    console.log(`Pages: ${pages.map((p) => p.path).join(', ')} | modes: ${MODES.join(', ')} | runs: ${RUNS}`)

    chrome = await launch({
      chromePath: chromium.executablePath(),
      chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
    })

    for (const page of pages) {
      for (const mode of MODES) {
        const scores = Object.fromEntries(CATEGORIES.map((c) => [c, []]))
        const metrics = { lcp: [], cls: [], tbt: [] }

        for (let run = 1; run <= RUNS; run++) {
          const url = `${BASE_URL}${page.path}`
          const flags = {
            port: chrome.port,
            output: ['html', 'json'],
            logLevel: 'error',
            onlyCategories: CATEGORIES,
            formFactor: mode,
            screenEmulation:
              mode === 'mobile'
                ? { mobile: true, width: 390, height: 844, deviceScaleFactor: 2, disabled: false }
                : { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false },
          }
          const config = mode === 'desktop' ? (await import('lighthouse/core/config/desktop-config.js')).default : undefined

          console.log(`> ${page.name} [${mode}] run ${run}/${RUNS}`)
          const result = await lighthouse(url, flags, config)
          if (!result) throw new Error(`Lighthouse returned no result for ${url}`)

          const [html, json] = result.report
          const base = path.join(OUT_DIR, `${page.name}-${mode}-run${run}`)
          await writeFile(`${base}.html`, html)
          await writeFile(`${base}.json`, json)

          for (const category of CATEGORIES) scores[category].push(Math.round((result.lhr.categories[category]?.score ?? 0) * 100))
          metrics.lcp.push(result.lhr.audits['largest-contentful-paint']?.numericValue ?? 0)
          metrics.cls.push(result.lhr.audits['cumulative-layout-shift']?.numericValue ?? 0)
          metrics.tbt.push(result.lhr.audits['total-blocking-time']?.numericValue ?? 0)
        }

        const entry = {
          page: page.name,
          path: page.path,
          mode,
          runs: RUNS,
          scores: Object.fromEntries(CATEGORIES.map((c) => [c, median(scores[c])])),
          lcpMs: Math.round(median(metrics.lcp)),
          cls: Number(median(metrics.cls).toFixed(3)),
          tbtMs: Math.round(median(metrics.tbt)),
        }
        summary.push(entry)
        console.log(
          `  perf ${entry.scores.performance} | a11y ${entry.scores.accessibility} | bp ${entry.scores['best-practices']} | seo ${entry.scores.seo} | LCP ${entry.lcpMs}ms | CLS ${entry.cls} | TBT ${entry.tbtMs}ms`,
        )
      }
    }
  } finally {
    await chrome?.kill()
    stop()
  }

  await writeFile(path.join(OUT_DIR, 'summary.json'), JSON.stringify(summary, null, 2))
  const lines = [
    '# Lighthouse (mediana das execuções)',
    '',
    '| Página | Modo | Perf | A11y | Best Practices | SEO | LCP (ms) | CLS | TBT (ms) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...summary.map(
      (e) =>
        `| \`${e.path}\` | ${e.mode} | ${e.scores.performance} | ${e.scores.accessibility} | ${e.scores['best-practices']} | ${e.scores.seo} | ${e.lcpMs} | ${e.cls} | ${e.tbtMs} |`,
    ),
    '',
  ]
  await writeFile(path.join(OUT_DIR, 'summary.md'), lines.join('\n'))
  console.log(`\nReports written to ${path.relative(ROOT, OUT_DIR)}${path.sep}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
