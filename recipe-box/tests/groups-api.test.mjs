// Ingredient sections come through the AI endpoints: the prompt asks for them and the answer keeps them.
// Needs: node tests/mock-gemini-min.mjs 4011 &
//   GEMINI_API_KEY=gk GEMINI_BASE_URL=http://localhost:4011 RECIPE_IMPORT_PASSCODE=sesame npx vite --port 5210 &
let pass = 0, fail = 0
const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok ? '' : '  -> ' + String(d).slice(0, 250)}`) }
const post = async (ep, body) => (await fetch(`http://localhost:5210/api/${ep}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-import-passcode': 'sesame' }, body: JSON.stringify(body) })).json()
const asked = async () => (await (await fetch('http://localhost:4011/__requests')).json())

let j = await post('extract', { text: 'APPLE PIE. For the crust: flour, butter, cold water. For the filling: apples, sugar, cinnamon, lemon juice, butter. Mix, bake.' })
const ing = j.recipe?.ingredients ?? []
check('sections come back on each ingredient', ing.length === 8 && ing.slice(0, 3).every((i) => i.group === 'Crust') && ing.slice(3).every((i) => i.group === 'Filling'), JSON.stringify(ing.map((i) => i.group)))
const last = (await asked()).at(-1).body
const sys = JSON.stringify(last)
check('the prompt tells the model to divide ingredients into parts', /divides its ingredients into parts/.test(sys) && /"group"/.test(sys))
check('and the answer schema has a group field on ingredients', /"group"/.test(JSON.stringify(last.generationConfig ?? last.config ?? {})), JSON.stringify(last.generationConfig ?? {}).slice(0, 200))
j = await post('extract', { text: 'Quick noodles, boil noodles and add an egg, simple.' })
check('a recipe with no parts has no group at all', j.recipe.ingredients.every((i) => !('group' in i)), JSON.stringify(j.recipe?.ingredients))
j = await post('generate', { prompt: 'a PIE with crust and filling' })
check('Ask AI keeps the parts too', j.recipe?.ingredients?.[0]?.group === 'Crust' && j.recipe.ingredients.at(-1).group === 'Filling', JSON.stringify(j).slice(0, 200))
const gen = JSON.stringify((await asked()).at(-1).body)
check('and asks for them when a dish has distinct parts', /distinct parts/.test(gen))
j = await post('generate', { prompt: 'make it vegan PIE', previous: { title: 'Apple Pie', description: '', ingredients: [{ quantity: '1 cup', name: 'flour', group: 'Crust' }, { quantity: '3', name: 'apples', group: 'Filling' }], steps: ['Bake.'], prepMinutes: 10, cookMinutes: 30, servings: 8 } })
const edit = JSON.stringify((await asked()).at(-1).body)
check('an edit sends the current parts to the model', /Crust/.test(edit) && /Filling/.test(edit) && /"group"/.test(edit))
j = await post('generate', { prompt: 'x PIE', previous: { title: 't', description: '', ingredients: [{ quantity: '1', name: 'a', group: 'g'.repeat(100) }], steps: [], prepMinutes: null, cookMinutes: null, servings: null } })
check('an over-long section name is refused, not stored', j.error === 'bad_request' || j.message, JSON.stringify(j).slice(0, 120))
console.log(`\n${pass}/${pass + fail} passed`)
