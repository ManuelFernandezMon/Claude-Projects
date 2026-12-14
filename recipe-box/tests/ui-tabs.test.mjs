// The two windows of a recipe (Ingredients | Instructions) and the trimmed texts.
// Needs: RECIPE_IMPORT_PASSCODE=x npx vite --port 5201 &   (no accounts)
import { createRequire } from 'node:module'
import fs from 'node:fs'
const base = ['/opt/node-tools/package.json', new URL('../package.json', import.meta.url).pathname].find((p) => fs.existsSync(p))
const { chromium } = createRequire(base)('playwright')
const APP = 'http://localhost:5201'
let pass = 0, fail = 0
const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok ? '' : '  -> ' + String(d).slice(0, 250)}`) }
const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
const errors = []; page.on('pageerror', (e) => errors.push(e.message))
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort())
const open = async (title) => { await page.goto(APP + '/', { waitUntil: 'networkidle' }); await page.locator('ul.grid li').first().waitFor(); await page.locator('ul.grid li').filter({ hasText: title }).locator('.card__link').click(); await page.getByRole('heading', { name: title, level: 1 }).waitFor() }
const tab = (n) => page.getByRole('tab', { name: n })

await open('Banana Oat Pancakes')
check('two tabs: Ingredients and Instructions', (await page.getByRole('tab').allInnerTexts()).join('|') === 'Ingredients|Instructions')
check('the recipe opens on Ingredients', (await tab('Ingredients').getAttribute('aria-selected')) === 'true' && (await page.locator('ul.checklist').first().isVisible()))
check('the instructions are hidden until asked', !(await page.getByText('Mash the bananas in a bowl').isVisible()))
await page.getByLabel(/Ripe bananas/).check()
await tab('Instructions').click()
check('Instructions shows the steps and hides the ingredients', (await page.getByText('Mash the bananas in a bowl').isVisible()) && !(await page.locator('ul.checklist').first().isVisible()))
check('the selected tab is marked', (await tab('Instructions').getAttribute('aria-selected')) === 'true' && (await tab('Ingredients').getAttribute('aria-selected')) === 'false')
await tab('Ingredients').click()
check('back on Ingredients, the tick is still there', await page.getByLabel(/Ripe bananas/).isChecked())
for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'More servings' }).click()
await tab('Instructions').click(); await tab('Ingredients').click()
check('scaled amounts survive switching windows', (await page.locator('.checklist li').first().innerText()).replace(/\s+/g, ' ').startsWith('4 Ripe bananas'), await page.locator('.checklist li').first().innerText())
await tab('Ingredients').focus(); await page.keyboard.press('ArrowRight')
check('the arrow keys move between the tabs', (await tab('Instructions').getAttribute('aria-selected')) === 'true')
await page.keyboard.press('ArrowLeft')
check('...in both directions', (await tab('Ingredients').getAttribute('aria-selected')) === 'true')
const box = await tab('Ingredients').boundingBox()
check('tabs are easy to tap (44 px)', box.height >= 44, JSON.stringify(box))
check('a title for each window stays available to screen readers', (await page.locator('h2.sr-only').count()) >= 1)
await open('Garlic Roasted Potatoes')
check('another recipe opens on Ingredients too', (await tab('Ingredients').getAttribute('aria-selected')) === 'true')
await tab('Instructions').click(); await page.goBack(); await open('Garlic Roasted Potatoes')
check('and coming back to a recipe starts on Ingredients again', (await tab('Ingredients').getAttribute('aria-selected')) === 'true')

// a long recipe: the tab bar stays in view and the other window starts under it
await page.goto(APP + '/recipes/new', { waitUntil: 'networkidle' })
await page.getByLabel('Title', { exact: true }).fill('Long List')
for (let i = 1; i <= 24; i++) { if (i > 1) await page.getByRole('button', { name: '+ Add ingredient' }).click(); await page.getByLabel(`Ingredient ${i} quantity`).fill(String(i)); await page.getByLabel(`Ingredient ${i} name`).fill('item ' + i) }
await page.getByRole('button', { name: '+ Add step' }).click().catch(() => undefined)
await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Do the thing.')
await page.getByRole('button', { name: 'Save recipe' }).click(); await page.getByRole('heading', { name: 'Long List', level: 1 }).waitFor()
await page.evaluate(() => window.scrollTo(0, 900)); await page.waitForTimeout(300)
const bar = await page.locator('.tabs-anchor').boundingBox(); const top = await page.locator('.topbar').boundingBox()
check('scrolled far down a long list, the tab bar is still on screen under the top bar', bar.y >= 0 && bar.y < 140 && bar.y >= top.y + top.height - 2, JSON.stringify([bar, top.height]))
await tab('Instructions').click(); await page.waitForTimeout(400)
const step = await page.getByText('Do the thing.').boundingBox()
check('switching to Instructions after scrolling shows the steps right under the bar (not far below)', step && step.y > bar.y && step.y < 400, JSON.stringify(step))

// the trimmed texts
await page.goto(APP + '/import', { waitUntil: 'networkidle' })
const imp = await page.locator('main').innerText()
check('Import has no long explanations (Fast mode keeps just its name)', /Fast mode/.test(imp) && !/Sends each video|much smaller upload|Videos and screenshots need a Gemini key|AI turns a video/.test(imp), imp.slice(0, 200))
await page.goto(APP + '/backup', { waitUntil: 'networkidle' }); await page.getByText(/Cloud accounts are not set up/).waitFor()
const bk = await page.locator('main').innerText()
check('Backup lost the storage jargon and the long blurbs', !/Persistent storage|embedded as base64|Opens the share sheet|same-ID/.test(bk), bk.slice(0, 200))
check('but keeps the safety warning, the export and the import', /Export all data/.test(bk) && /Choose backup file/.test(bk) && /stored only/.test(bk))
check('no page errors', errors.length === 0, errors.join(' | '))
console.log(`\n${pass}/${pass + fail} passed`); await browser.close()
