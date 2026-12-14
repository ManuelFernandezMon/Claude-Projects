// Ingredient sections in the plain-text exports and in AI edits (pure functions, no browser).
// Run: node tests/lib-groups.test.mjs   (copies the needed files to a temp folder because they import without ".ts")
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rb-groups-'))
fs.mkdirSync(path.join(dir, 'lib'))
for (const f of ['recipeText', 'recipeDiff', 'format', 'id', 'measures', 'units']) {
  const src = fs.readFileSync(new URL(`../src/lib/${f}.ts`, import.meta.url), 'utf8').replace(/(from '\.\/[A-Za-z0-9_-]+)'/g, "$1.ts'")
  fs.writeFileSync(path.join(dir, 'lib', f + '.ts'), src)
}
const { ingredientsToText, recipeToText } = await import(path.join(dir, 'lib/recipeText.ts'))
const { applyProposal, toImported } = await import(path.join(dir, 'lib/recipeDiff.ts'))
const { scaleIngredient } = await import(path.join(dir, 'lib/measures.ts'))
let pass = 0, fail = 0
const eq = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok ? '' : `\n      got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`}`) }
const ing = (id, name, quantity, group) => ({ id, name, quantity, ...(group ? { group } : {}) })
const recipe = { id: 'r', title: 'Pie', description: '', steps: ['Bake.'], ingredients: [ing('1', 'flour', '1 cup', 'Crust'), ing('2', 'butter', '1/2 cup', 'Crust'), ing('3', 'apples', '4', 'Filling'), ing('4', 'sugar', '1/2 cup', 'Filling')], checked: [], categoryIds: [], imageIds: [], createdAt: 1, updatedAt: 1 }

eq('copied ingredients show each part above its ingredients', ingredientsToText(recipe), 'Crust:\n1 cup flour\n1/2 cup butter\n\nFilling:\n4 apples\n1/2 cup sugar')
const flat = { ...recipe, ingredients: recipe.ingredients.map(({ group: _g, ...r }) => r) }
eq('a recipe with no parts copies exactly as before', ingredientsToText(flat), '1 cup flour\n1/2 cup butter\n4 apples\n1/2 cup sugar')
eq('the whole-recipe text has the parts too', recipeToText(recipe).includes('Ingredients\nCrust:\n- 1 cup flour\n- 1/2 cup butter\n\nFilling:\n- 4 apples\n- 1/2 cup sugar\n\nInstructions'), true)
eq('an ungrouped start followed by a part', ingredientsToText({ ...recipe, ingredients: [ing('1', 'salt', '1 tsp'), ing('2', 'jam', '2 tbsp', 'Glaze')] }), '1 tsp salt\n\nGlaze:\n2 tbsp jam')
eq('the AI is sent the parts', toImported(recipe).ingredients.map((i) => i.group), ['Crust', 'Crust', 'Filling', 'Filling'])
eq('and none for a recipe without parts', toImported(flat).ingredients.some((i) => 'group' in i), false)
const proposal = { ...toImported(recipe), ingredients: [{ quantity: '1 cup', name: 'flour', group: 'Base' }, { quantity: '1/2 cup', name: 'butter', group: 'Crust' }, { quantity: '4', name: 'apples', group: 'Filling' }, { quantity: '1 tsp', name: 'nutmeg', group: 'Filling' }, { quantity: '1', name: 'egg' }] }
const applied = applyProposal(recipe, proposal)
eq('an AI edit can move an ingredient to another part, keeping its id', applied.ingredients.slice(0, 2).map((i) => [i.id, i.group]), [['1', 'Base'], ['2', 'Crust']])
eq('a new ingredient joins the part the AI gave it; none means no part', [applied.ingredients[3].group, applied.ingredients[4].group], ['Filling', undefined])
eq('an unchanged ingredient is the same object (so its conversions stay)', applied.ingredients[2] === recipe.ingredients[2], true)
eq('unchanged ingredient keeps id and part', [applied.ingredients[2].id, applied.ingredients[2].group], ['3', 'Filling'])
eq('scaling keeps the part', scaleIngredient(recipe.ingredients[0], 2).group, 'Crust')
console.log(`\n${pass}/${pass + fail} passed`)
