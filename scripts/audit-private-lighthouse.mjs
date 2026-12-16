import fs from 'node:fs/promises'
import path from 'node:path'
import lighthouse from 'lighthouse'
import { throttling as lighthouseThrottling } from 'lighthouse/core/config/constants.js'
import puppeteer from 'puppeteer-core'
import { chromium } from 'playwright'

const frontendOrigin = 'http://127.0.0.1:4173'
const apiOrigin = 'http://localhost:3000'
const debugPort = 9225
const outputDir = path.resolve('reports/frontend/private-audit-current')
const userDataDir = path.resolve('reports/frontend/private-audit-chrome-profile')

const privateRoutes = [
  '/dashboard',
  '/settingaccount',
  '/sport/booking',
  '/sport/court',
  '/sport/harga',
  '/sport/paket',
  '/sport/promo',
  '/sport/membership',
  '/testimoni',
  '/kontak-lokasi',
  '/pelanggan',
  '/admin/customers',
  '/admin/cms/unit-bisnis',
  '/laporan',
  '/admin/reports',
  '/admin/activities',
  '/admin/invoices',
  '/admin/portfolio',
  '/admin/role-permissions',
  '/staff',
  '/admin/trash',
]

const args = process.argv.slice(2)
const runs = Number(args.find((arg) => arg.startsWith('--runs='))?.split('=')[1] ?? 1)
const routeFilter = args.find((arg) => arg.startsWith('--routes='))?.split('=')[1]
const deviceFilter = args.find((arg) => arg.startsWith('--devices='))?.split('=')[1]
const routes = routeFilter
  ? routeFilter.split(',').map((route) => route.startsWith('/') ? route : `/${route}`)
  : privateRoutes
const devices = deviceFilter ? deviceFilter.split(',') : ['mobile', 'desktop']

const browser = await puppeteer.launch({
  executablePath: chromium.executablePath(),
  userDataDir,
  headless: true,
  args: [`--remote-debugging-port=${debugPort}`, '--no-sandbox'],
})

try {
  const loginResponse = await fetch(`${apiOrigin}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'admin@obcgroup.com', password: 'Admin123!' }),
  })
  if (!loginResponse.ok) throw new Error(`Login failed: ${loginResponse.status}`)
  const loginJson = await loginResponse.json()
  const session = {
    ...loginJson.data,
    sessionExpiresAt: Date.now() + 3 * 60 * 60 * 1000,
  }

  const page = await browser.newPage()
  await page.setCacheEnabled(true)
  await page.evaluateOnNewDocument(({ storedSession, sessionKey }) => {
    sessionStorage.setItem(sessionKey, JSON.stringify(storedSession))
  }, { storedSession: session, sessionKey: 'obc.audit.session' })
  await page.goto(`${frontendOrigin}/login?auditSession=1`, { waitUntil: 'domcontentloaded' })

  await fs.mkdir(outputDir, { recursive: true })
  const summary = []

  for (const device of devices) {
    for (const route of routes) {
      for (let run = 1; run <= runs; run += 1) {
        const label = route.replace(/^\//, '').replaceAll('/', '-') || 'home'
        const outputName = `${label}-${device}-${run}`
        const result = await lighthouse(`${frontendOrigin}${route}?auditSession=1`, {
          port: debugPort,
          output: 'json',
          logLevel: 'error',
          onlyCategories: ['performance'],
          disableStorageReset: true,
          formFactor: device,
          throttling: device === 'desktop'
            ? lighthouseThrottling.desktopDense4G
            : undefined,
          screenEmulation: device === 'mobile'
            ? { mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75, disabled: false }
            : { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false },
        }, undefined, page)

        if (!result) throw new Error(`Lighthouse returned no result for ${route} ${device}`)
        const report = result.lhr
        const performance = Math.round((report.categories.performance?.score ?? 0) * 100)
        const metric = (id) => report.audits[id]?.numericValue ?? null
        const entry = {
          route,
          device,
          run,
          performance,
          finalDisplayedUrl: report.finalDisplayedUrl,
          lcpMs: metric('largest-contentful-paint'),
          tbtMs: metric('total-blocking-time'),
          cls: metric('cumulative-layout-shift'),
          fcpMs: metric('first-contentful-paint'),
          speedIndexMs: metric('speed-index'),
        }
        summary.push(entry)
        await fs.writeFile(path.join(outputDir, `${outputName}.report.json`), JSON.stringify(report, null, 2))
        console.log(JSON.stringify(entry))
      }
    }
  }

  await fs.writeFile(path.join(outputDir, 'summary.json'), JSON.stringify(summary, null, 2))
} finally {
  await browser.close()
}
