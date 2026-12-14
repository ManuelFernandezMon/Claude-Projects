import { Fragment, useState, type ReactNode } from 'react'
import { recipeStore } from '../storage/recipeStore'
import type { Ingredient } from '../types'
import { errorMessage } from '../lib/format'
import { showQuantity, type UnitMode } from '../lib/measures'

/** Consecutive ingredients of the same part of the dish ("Crust", "Filling"), in order. A recipe with no parts is one run. */
function runsOf(ingredients: Ingredient[]): { group?: string; items: Ingredient[] }[] {
  const runs: { group?: string; items: Ingredient[] }[] = []
  for (const ing of ingredients) {
    const last = runs[runs.length - 1]
    if (last && last.group === ing.group) last.items.push(ing)
    else runs.push({ group: ing.group, items: [ing] })
  }
  return runs
}

interface Props {
  recipeId: string
  ingredients: Ingredient[]
  initialChecked: string[]
  mode?: UnitMode
  /** Rendered under the heading (the unit switch). */
  controls?: ReactNode
  /** Rendered under the list (the AI measurement helper). */
  footer?: ReactNode
  /** The servings stepper, shown between the heading and the unit switch. */
  scaler?: ReactNode
}

export function IngredientChecklist({ recipeId, ingredients, initialChecked, mode = 'written', controls, footer, scaler }: Props) {
  const [checked, setChecked] = useState<string[]>(initialChecked)
  const [error, setError] = useState<string>()

  async function persist(next: string[]) {
    const prev = checked
    setChecked(next)
    try {
      await recipeStore.setChecked(recipeId, next)
      setError(undefined)
    } catch (e) {
      setChecked(prev)
      setError(`Could not save: ${errorMessage(e)}`)
    }
  }

  function toggle(id: string) {
    void persist(checked.includes(id) ? checked.filter((c) => c !== id) : [...checked, id])
  }

  const done = ingredients.filter((i) => checked.includes(i.id)).length

  return (
    <section aria-labelledby="ingredients-h">
      <div className="section-head section-head--end">
        <h2 id="ingredients-h" className="sr-only">
          Ingredients
        </h2>
        {ingredients.length > 0 && (
          <span className="muted mono" aria-live="polite">
            {done}/{ingredients.length}
          </span>
        )}
      </div>
      {scaler}
      {controls}
      {footer}
      {ingredients.length === 0 ? (
        <p className="muted">No ingredients listed.</p>
      ) : (
        <>
          {runsOf(ingredients).map((run, k) => (
            <Fragment key={`${k}-${run.group ?? ''}`}>
              {run.group && <h3 className="check-group">{run.group}</h3>}
              <ul className="checklist">
            {run.items.map((ing) => {
              const on = checked.includes(ing.id)
              const shown = showQuantity(ing, mode)
              return (
                <li key={ing.id}>
                  <label className={`check${on ? ' check--on' : ''}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(ing.id)} />
                    <span className="check__text">
                      {shown.text && (
                        <span className="check__qty">
                          {shown.approx && !shown.extra ? '≈ ' : ''}
                          {shown.text}
                        </span>
                      )}
                      <span>{ing.name}</span>
                      {shown.extra && (
                        <span className="check__alt">
                          ({shown.approx ? '≈ ' : ''}
                          {shown.extra})
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              )
            })}
              </ul>
            </Fragment>
          ))}
          <button type="button" className="btn btn--ghost" onClick={() => void persist([])} disabled={done === 0}>
            Reset checklist
          </button>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
