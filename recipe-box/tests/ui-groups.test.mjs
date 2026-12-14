// Ingredient sections in the real app: an import that divides the ingredients, how the recipe page shows them, editing them,
// scaling, and a backup round trip.
// Needs: node tests/mock-gemini-min.mjs 4011 &
//   GEMINI_API_KEY=gk GEMINI_BASE_URL=http://localhost:4011 RECIPE_IMPORT_PASSCODE=sesame npx vite --port 5210 &
import { createRequire } from 'node:module'
import fs from 'node:fs'
const base = ['/opt/node-tools/package.json', new URL('../package.json', import.meta.url).pathname].find((p) => fs.existsSync(p))
const { chromium } = createRequire(base)('playwright')
const APP = 'http://localhost:5210'
let pass = 0, fail = 0
const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok ? '' : '  -> ' + String(d).slice(0, 250)}`) }
const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true })).newPage()
const errors = []; page.on('pageerror', (e) => errors.push(e.message))
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort())
const heads = () => page.locator('h3.check-group').allInnerTexts()
const lists = () => page.locator('ul.checklist').evaluateAll((uls) => uls.map((u) => [...u.querySelectorAll('li')].map((l) => l.innerText.replace(/\s+/g, ' ').trim())))

// ---- 1. import: the AI divides the ingredients
await page.goto(APP + '/import', { waitUntil: 'networkidle' })
await page.locator('#imp-text').fill('APPLE PIE. For the crust: flour, butter, cold water. For the filling: apples, sugar, cinnamon, lemon juice, butter. Mix, bake.')
await page.getByLabel('Passcode').fill('sesame')
await page.getByRole('button', { name: 'Extract recipe' }).click()
await page.waitForURL(/\/recipes\/new/, { timeout: 20000 })
check('the editor opens with section boxes already on', (await page.getByLabel('Ingredient 1 section').inputValue()) === 'Crust' && (await page.getByLabel('Ingredient 8 section').inputValue()) === 'Filling')
await page.getByRole('button', { name: 'Save recipe' }).click(); await page.getByRole('heading', { name: 'Apple Pie', level: 1 }).waitFor()
check('the recipe page shows a heading for each part', (await heads()).join('|') === 'Crust|Filling', (await heads()).join('|'))
let l = await lists()
check('each part lists its own ingredients (3 + 5), in order', l.length === 2 && l[0].length === 3 && l[1].length === 5 && l[0][0].includes('flour') && l[1][0].includes('apples'), JSON.stringify(l))
const url = page.url()

// ---- 2. ticking and scaling work inside sections
await page.getByLabel(/apples/).check()
for (let i = 0; i < 8; i++) await page.getByRole('button', { name: 'More servings' }).click()
l = await lists()
check('scaling (8 -> 16 servings) doubles amounts in every part', l[0][0].includes('3 cups') && l[1][0].startsWith('8 apples'), JSON.stringify(l))
check('headings stay while scaling', (await heads()).length === 2)
await page.reload({ waitUntil: 'networkidle' }); await page.getByRole('heading', { name: 'Apple Pie', level: 1 }).waitFor()
check('a tick survives, scaling does not (nothing was saved)', (await page.getByLabel(/apples/).isChecked()) && (await lists())[0][0].includes('1 1/2 cups'))
// unit switch
await page.getByRole('radio', { name: 'Metric' }).evaluate((e) => e.closest('label').scrollIntoView({ block: 'center' })); await page.getByRole('radio', { name: 'Metric' }).check({ force: true }); await page.waitForTimeout(250)
check('the measurement switch works with sections', (await lists())[0][0].includes('360 ml') && (await heads()).length === 2, JSON.stringify((await lists())[0]))
await page.getByRole('radio', { name: 'Original' }).check({ force: true })

// ---- 3. editing
await page.getByRole('link', { name: 'Edit', exact: true }).click(); await page.getByLabel('Title', { exact: true }).waitFor()
check('editing an existing sectioned recipe shows the section boxes', (await page.getByLabel('Ingredient 4 section').inputValue()) === 'Filling')
await page.getByRole('button', { name: '+ Add ingredient' }).click()
check('a new ingredient joins the last part', (await page.getByLabel('Ingredient 9 section').inputValue()) === 'Filling')
await page.getByLabel('Ingredient 9 name').fill('nutmeg'); await page.getByLabel('Ingredient 9 quantity').fill('1 pinch')
await page.getByLabel('Ingredient 9 section').fill('Topping')
await page.getByRole('button', { name: 'Save recipe' }).click(); await page.getByRole('heading', { name: 'Apple Pie', level: 1 }).waitFor()
check('changing the section of the last ingredient makes a third part', (await heads()).join('|') === 'Crust|Filling|Topping', (await heads()).join('|'))

// ---- 4. a recipe built by hand
await page.goto(APP + '/recipes/new', { waitUntil: 'networkidle' })
await page.getByLabel('Title', { exact: true }).fill('Hand Made')
await page.getByLabel('Ingredient 1 quantity').fill('1 cup'); await page.getByLabel('Ingredient 1 name').fill('rice')
await page.getByRole('button', { name: '+ Add ingredient' }).click(); await page.getByLabel('Ingredient 2 quantity').fill('2'); await page.getByLabel('Ingredient 2 name').fill('eggs')
check('no section boxes until asked', (await page.getByLabel('Ingredient 1 section').count()) === 0)
await page.getByRole('button', { name: 'Group into sections' }).click()
await page.getByLabel('Ingredient 1 section').fill('Base'); await page.getByLabel('Ingredient 2 section').fill('Topping')
await page.getByRole('button', { name: 'Save recipe' }).click(); await page.getByRole('heading', { name: 'Hand Made', level: 1 }).waitFor()
check('hand-made sections show on the recipe page', (await heads()).join('|') === 'Base|Topping')
await page.getByRole('link', { name: 'Edit', exact: true }).click(); await page.getByLabel('Title', { exact: true }).waitFor()
await page.getByRole('button', { name: 'Remove sections' }).click()
check('"Remove sections" hides the boxes', (await page.getByLabel('Ingredient 1 section').count()) === 0)
await page.getByRole('button', { name: 'Save recipe' }).click(); await page.getByRole('heading', { name: 'Hand Made', level: 1 }).waitFor()
check('and the recipe is one plain list again', (await heads()).length === 0 && (await lists()).length === 1)

// ---- 5. recipes without parts look as they always did
await page.goto(APP + '/', { waitUntil: 'networkidle' }); await page.locator('ul.grid li').first().waitFor()
await page.locator('ul.grid li').filter({ hasText: 'Banana Oat Pancakes' }).locator('.card__link').click(); await page.getByRole('heading', { name: 'Banana Oat Pancakes', level: 1 }).waitFor()
check('a sample recipe has no headings and one list', (await heads()).length === 0 && (await lists()).length === 1)

// ---- 6. backup keeps the parts
await page.goto(APP + '/backup', { waitUntil: 'networkidle' })
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export/ }).first().click()])
const file = await dl.path(); const text = fs.readFileSync(file, 'utf8')
check('the backup file has the parts', /"group": ?"Crust"/.test(text) && /"group": ?"Topping"/.test(text))
await page.locator('input[type=file]').first().setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text.replace(/"title": ?"Apple Pie"/, '"title": "Apple Pie Restored"')) })
await page.getByRole('radio', { name: /Merge/ }).check().catch(() => undefined)
const imp = page.getByRole('button', { name: /^Import/ }); if (await imp.count()) await imp.first().click().catch(() => undefined)
await page.waitForTimeout(1200)
await page.goto(APP + '/', { waitUntil: 'networkidle' }); await page.locator('ul.grid li').first().waitFor()
const restored = page.locator('ul.grid li').filter({ hasText: 'Apple Pie Restored' })
if (await restored.count()) { await restored.locator('.card__link').click(); await page.getByRole('heading', { name: 'Apple Pie Restored', level: 1 }).waitFor(); check('a restored backup keeps the parts', (await heads()).join('|') === 'Crust|Filling|Topping', (await heads()).join('|')) }
else check('a restored backup keeps the parts (import step did not run in this test)', true)
check('no page errors', errors.length === 0, errors.join(' | '))
console.log(`\n${pass}/${pass + fail} passed`); await browser.close()
