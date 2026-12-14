import type { Recipe } from '../types'
import { formatMinutes } from './format'

const line = (i: { quantity?: string; name: string }) => [i.quantity, i.name].filter(Boolean).join(' ')

type Row = { quantity?: string; name: string; group?: string }

/** The ingredient lines, with the name of each part ("Crust:") above its ingredients when the recipe has parts. */
function ingredientLines(ingredients: Row[], bullet: string): string[] {
  const out: string[] = []
  let current: string | undefined
  ingredients.forEach((i, idx) => {
    if (i.group && i.group !== current) out.push(`${idx > 0 ? '\n' : ''}${i.group}:`)
    current = i.group
    out.push(`${bullet}${line(i)}`)
  })
  return out
}

/** One ingredient per line, e.g. for pasting into a notes or shopping app. */
export function ingredientsToText(recipe: Recipe): string {
  return ingredientLines(recipe.ingredients, '').join('\n')
}

/** A plain-text version of the whole recipe for messages and notes. */
export function recipeToText(recipe: Recipe): string {
  const facts = [
    recipe.prepMinutes ? `Prep ${formatMinutes(recipe.prepMinutes)}` : '',
    recipe.cookMinutes ? `Cook ${formatMinutes(recipe.cookMinutes)}` : '',
    recipe.servings ? `Serves ${recipe.servings}` : '',
  ].filter(Boolean)
  const parts = [recipe.title]
  if (facts.length) parts.push(facts.join(', '))
  if (recipe.ingredients.length) parts.push(`Ingredients\n${ingredientLines(recipe.ingredients, '- ').join('\n')}`)
  if (recipe.steps.length) parts.push(`Instructions\n${recipe.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`)
  if (recipe.sourceUrl) parts.push(`Source: ${recipe.sourceUrl}`)
  return parts.join('\n\n')
}
