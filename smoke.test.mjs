import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

test('built module runs under the GitHub Pages project path', async t => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
  t.after(() => server.close())
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/chromium' })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } })
  const response = await page.goto('http://127.0.0.1:4173/wake-rush/')
  assert.equal(response.status(), 200)
  assert.equal(await page.locator('#status').textContent(), 'Deployment check passed.')
})
