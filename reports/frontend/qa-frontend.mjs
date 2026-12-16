import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const reportDirectory = dirname(fileURLToPath(import.meta.url))
const previewUrl = process.env.PREVIEW_URL || 'http://127.0.0.1:4173'
const apiUrl = process.env.API_URL || 'http://localhost:3000/api/v1/health'
const rounds = 50

function percentile(values, percentileValue) {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.ceil(percentileValue * sorted.length) - 1]
}

function summarize(samples) {
  const values = samples.filter((sample) => sample.ok).map((sample) => sample.ms)
  const differences = values.slice(1).map((value, index) => Math.abs(value - values[index]))
  return {
    total: samples.length,
    success: values.length,
    gagal: samples.length - values.length,
    packetLossPercent: samples.length ? ((samples.length - values.length) / samples.length) * 100 : null,
    minimumMs: values.length ? Math.min(...values) : null,
    rataRataMs: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null,
    maksimumMs: values.length ? Math.max(...values) : null,
    jitterMs: differences.length ? differences.reduce((sum, value) => sum + value, 0) / differences.length : null,
  }
}

async function probe(url) {
  const samples = []
  for (let index = 0; index < rounds; index += 1) {
    const started = performance.now()
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(3000) })
      await response.body?.cancel()
      samples.push({ ok: response.ok, status: response.status, ms: performance.now() - started })
    } catch (error) {
      samples.push({ ok: false, error: error.name, ms: performance.now() - started })
    }
  }
  return { url, ...summarize(samples), samples }
}

function browserWorkingSetBytes() {
  if (process.platform !== 'win32') return null
  try {
    const command = `$root=${process.pid}; $all=Get-CimInstance Win32_Process; $ids=@($root); do { $children=@($all | Where-Object { $ids -contains $_.ParentProcessId } | Select-Object -ExpandProperty ProcessId); $new=@($children | Where-Object { $ids -notcontains $_ }); $ids += $new } while ($new.Count -gt 0); ($all | Where-Object { $ids -contains $_.ProcessId -and $_.Name -match '^chrome' } | Measure-Object -Property WorkingSetSize -Sum).Sum`
    const output = execFileSync('powershell.exe', ['-NoProfile', '-Command', command], { encoding: 'utf8' }).trim()
    const bytes = Number(output)
    return Number.isFinite(bytes) ? bytes : null
  } catch {
    return null
  }
}

async function measureTabLoad(browser, count) {
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 } })
  const pages = await Promise.all(Array.from({ length: count }, () => context.newPage()))
  const results = await Promise.all(pages.map(async (page) => {
    const started = performance.now()
    try {
      const response = await page.goto(previewUrl, { waitUntil: 'load', timeout: 90000 })
      return { ok: Boolean(response?.ok()), ms: performance.now() - started, status: response?.status() ?? null }
    } catch (error) {
      return { ok: false, ms: performance.now() - started, error: error.name }
    }
  }))
  const heapBytes = await Promise.all(pages.map(async (page) => {
    try {
      return await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null)
    } catch {
      return null
    }
  }))
  const durations = results.filter((result) => result.ok).map((result) => result.ms)
  const measuredHeap = heapBytes.filter((value) => typeof value === 'number')
  const result = {
    tabs: count,
    berhasil: results.filter((entry) => entry.ok).length,
    gagal: results.filter((entry) => !entry.ok).length,
    waktuRataRataMs: durations.length ? durations.reduce((sum, value) => sum + value, 0) / durations.length : null,
    p50Ms: percentile(durations, 0.5),
    p95Ms: percentile(durations, 0.95),
    p99Ms: percentile(durations, 0.99),
    maksimumMs: durations.length ? Math.max(...durations) : null,
    heapJavaScriptGabunganBytes: measuredHeap.length ? measuredHeap.reduce((sum, value) => sum + value, 0) : null,
    workingSetBrowserBytes: browserWorkingSetBytes(),
    rincian: results,
  }
  await Promise.all(pages.map((page) => page.close()))
  await context.close()
  return result
}

async function testSecurityAndLeak(browser) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const dialogs = []
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.type())
    await dialog.dismiss()
  })

  await page.goto(`${previewUrl}/dashboard`, { waitUntil: 'domcontentloaded' })
  await page.waitForURL('**/login', { timeout: 5000 }).catch(() => {})
  const adminGuard = { urlAkhir: page.url(), diarahkanKeLogin: new URL(page.url()).pathname === '/login' }
  await page.goto(`${previewUrl}/login`, { waitUntil: 'load' })
  const payload = '<script>alert(1)</script>'
  await page.locator('#email').fill(payload)
  await page.waitForTimeout(300)
  const xss = {
    inputMenyimpanTeks: await page.locator('#email').inputValue() === payload,
    dialogDieksekusi: dialogs.length > 0,
    jumlahDialog: dialogs.length,
  }

  const client = await context.newCDPSession(page)
  await client.send('Performance.enable')
  await client.send('HeapProfiler.enable')
  const collectHeap = async () => {
    await client.send('HeapProfiler.collectGarbage')
    const metrics = await client.send('Performance.getMetrics')
    return metrics.metrics.find((metric) => metric.name === 'JSHeapUsedSize')?.value ?? null
  }
  await page.goto(previewUrl, { waitUntil: 'load' })
  const heapAwal = await collectHeap()
  for (let index = 0; index < 30; index += 1) {
    await page.evaluate(() => {
      history.pushState({}, '', '/login')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await page.locator('#email').waitFor({ state: 'visible' })
    await page.evaluate(() => {
      history.pushState({}, '', '/')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await page.getByRole('heading', { name: 'Onny Barber Center' }).waitFor({ state: 'visible' })
  }
  const heapAkhir = await collectHeap()
  await client.detach()
  await context.close()
  return {
    adminGuard,
    ujiXssInert: xss,
    navigasiBolakBalik: { siklus: 30, heapAwalBytes: heapAwal, heapAkhirBytes: heapAkhir, selisihBytes: heapAwal === null || heapAkhir === null ? null : heapAkhir - heapAwal },
  }
}

async function measureThrottledLcp(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  await page.addInitScript(() => {
    window.__auditLcp = null
    new PerformanceObserver((entries) => {
      for (const entry of entries.getEntries()) window.__auditLcp = entry.startTime
    }).observe({ type: 'largest-contentful-paint', buffered: true })
  })
  const client = await context.newCDPSession(page)
  await client.send('Network.enable')
  await client.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
    connectionType: 'cellular4g',
  })
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const started = performance.now()
  const response = await page.goto(previewUrl, { waitUntil: 'load', timeout: 120000 })
  await page.waitForTimeout(1000)
  const lcp = await page.evaluate(() => window.__auditLcp)
  const result = { status: response?.status() ?? null, loadMs: performance.now() - started, lcpMs: lcp }
  await client.detach()
  await context.close()
  return result
}

await mkdir(reportDirectory, { recursive: true })
const jsonPath = join(reportDirectory, 'playwright-network-load-security.json')
const onlyFollowups = process.env.QA_ONLY_FOLLOWUPS === '1'
const result = onlyFollowups
  ? JSON.parse(await readFile(jsonPath, 'utf8'))
  : {
      tanggalUtc: new Date().toISOString(),
      targetPreview: previewUrl,
      rtt: {
        preview: await probe(previewUrl),
        api: await probe(apiUrl),
      },
    }

if (!onlyFollowups) {
  const headersResponse = await fetch(previewUrl)
  result.headerKeamanan = Object.fromEntries(
    ['content-security-policy', 'x-frame-options', 'x-content-type-options', 'referrer-policy']
      .map((name) => [name, headersResponse.headers.get(name)]),
  )
  await headersResponse.body?.cancel()
}

const browser = await chromium.launch({ headless: true })
try {
  if (!onlyFollowups) {
    result.loadtest = []
    for (const count of [20, 50, 100]) result.loadtest.push(await measureTabLoad(browser, count))
  }
  result.keamananDanMemori = await testSecurityAndLeak(browser)
  result.stressSlow4gCpu4x = await measureThrottledLcp(browser)
} finally {
  await browser.close()
}

const logPath = join(reportDirectory, 'playwright-network-load-security.log')
await writeFile(jsonPath, `${JSON.stringify(result, null, 2)}\n`)
const summary = [
  `Tanggal UTC: ${result.tanggalUtc}`,
  `Preview: ${previewUrl}`,
  `RTT preview (50 sampel): ${JSON.stringify(summarize(result.rtt.preview.samples))}`,
  `RTT API (50 sampel): ${JSON.stringify(summarize(result.rtt.api.samples))}`,
  `Header keamanan: ${JSON.stringify(result.headerKeamanan)}`,
  ...result.loadtest.map((entry) => `Load ${entry.tabs} tab: ${JSON.stringify({ berhasil: entry.berhasil, gagal: entry.gagal, rataRataMs: entry.waktuRataRataMs, p50Ms: entry.p50Ms, p95Ms: entry.p95Ms, p99Ms: entry.p99Ms, maksimumMs: entry.maksimumMs, heapJavaScriptGabunganBytes: entry.heapJavaScriptGabunganBytes, workingSetBrowserBytes: entry.workingSetBrowserBytes })}`),
  `Pentest frontend: ${JSON.stringify(result.keamananDanMemori)}`,
  `Stress Slow 4G + CPU 4x: ${JSON.stringify(result.stressSlow4gCpu4x)}`,
  `Raw JSON: ${jsonPath}`,
].join('\n')
await writeFile(logPath, `${summary}\n`)
console.log(summary)