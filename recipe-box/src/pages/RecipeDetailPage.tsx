import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CaretLeft, DotsThree, Sparkle } from '@phosphor-icons/react'
import { useParams } from 'react-router-dom'
import { Link, useNavigate } from '../lib/nav'
import { recipeStore } from '../storage/recipeStore'
import type { Recipe } from '../types'
import { useData } from '../hooks/useData'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { CategoryChip } from '../components/CategoryChip'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState } from '../components/EmptyState'
import { ImageGallery } from '../components/ImageGallery'
import { RecipeActionsSheet } from '../components/RecipeActionsSheet'
import { IngredientChecklist } from '../components/IngredientChecklist'
import { MeasureFill } from '../components/MeasureFill'
import { UnitToggle } from '../components/UnitToggle'
import { useUnitMode } from '../hooks/useUnitMode'
import { canConvert, needsAi, scaleIngredient } from '../lib/measures'
import { ServingsScale } from '../components/ServingsScale'
import { RecipeTabs, type RecipeTab } from '../components/RecipeTabs'
import { Spinner } from '../components/Spinner'
import { errorMessage, formatMinutes } from '../lib/format'
import { safeHttpUrl } from '../lib/url'

export function RecipeDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { categories, refresh } = useData()
  const [recipe, setRecipe] = useState<Recipe | null | undefined>(undefined) // undefined=loading, null=missing
  const [error, setError] = useState<string>()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [unitMode, setUnitMode] = useUnitMode()
  const [tab, setTab] = useState<RecipeTab>('ingredients') // each visit opens on the ingredients
  const tabsRef = useRef<HTMLDivElement>(null)
  const [factor, setFactor] = useState(1) // this visit only: never saved, and every recipe starts from what it says
  useDocumentTitle(recipe?.title)

  // the tab bar stays in view under the top bar while a long list scrolls
  useEffect(() => {
    const place = () => {
      const bar = document.querySelector('.topbar')?.getBoundingClientRect()
      if (bar && tabsRef.current) tabsRef.current.style.top = `${Math.round(bar.height)}px`
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [recipe])

  useEffect(() => {
    let cancelled = false
    setRecipe(undefined)
    setFactor(1)
    setTab('ingredients')
    recipeStore
      .getRecipe(id ?? '')
      .then((r) => {
        if (!cancelled) setRecipe(r ?? null)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(errorMessage(e))
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (error) return <EmptyState title="Could not load recipe">{error}</EmptyState>
  if (recipe === undefined) return <Spinner />
  if (recipe === null) {
    return (
      <EmptyState
        title="Recipe not found"
        action={
          <Link to="/" className="btn">
            Back to recipes
          </Link>
        }
      >
        It may have been deleted.
      </EmptyState>
    )
  }

  const recipeCategories = categories.filter((c) => recipe.categoryIds.includes(c.id))
  const source = safeHttpUrl(recipe.sourceUrl)
  const facts: [string, string][] = []
  if (recipe.prepMinutes) facts.push(['Prep', formatMinutes(recipe.prepMinutes)])
  if (recipe.cookMinutes) facts.push(['Cook', formatMinutes(recipe.cookMinutes)])
  if (recipe.servings) facts.push(['Serves', factor === 1 ? String(recipe.servings) : `${Math.max(1, Math.round(recipe.servings * factor))} (was ${recipe.servings})`])

  async function remove() {
    setConfirmDelete(false)
    try {
      await recipeStore.deleteRecipe(recipe!.id)
      await refresh()
      navigate('/', { replace: true }) // the recipe is gone: Back must not return to it
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <article className="stack">
      <Link to="/" className="back">
        <CaretLeft aria-hidden="true" weight="bold" />
        Recipes
      </Link>
      <header className="stack stack--tight">
        <h1 className="h1">
          {recipe.title} {recipe.isSample && <span className="badge badge--inline">SAMPLE</span>}
        </h1>
        {recipeCategories.length > 0 && (
          <div className="chips">
            {recipeCategories.map((c) => (
              <CategoryChip key={c.id} category={c} />
            ))}
          </div>
        )}
        {facts.length > 0 && (
          <dl className="facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>

      <ImageGallery imageIds={recipe.imageIds} title={recipe.title} recipeId={recipe.id} credits={recipe.photoCredits} />

      {recipe.aiGenerated && (
        <p className="notice notice--warn small" role="note">
          Written by the AI and <strong>not tested</strong>. Check quantities, times and allergies.
        </p>
      )}

      {recipe.aiEdited && !recipe.aiGenerated && (
        <p className="notice notice--warn small" role="note">
          Changed by the AI and <strong>not tested</strong>. Check quantities, times and allergies.
        </p>
      )}

      {source && (
        <p className="small">
          Source:{' '}
          <a href={source} target="_blank" rel="noopener noreferrer">
            {new URL(source).hostname.replace(/^www\./, '')}
            <ArrowUpRight aria-hidden="true" size={14} style={{ marginLeft: 4, verticalAlign: '-2px' }} />
          </a>
        </p>
      )}

      {recipe.description && <p className="prose">{recipe.description}</p>}

      <div ref={tabsRef} className="tabs-anchor">
        <RecipeTabs
          value={tab}
          onChange={(next) => {
            setTab(next)
            // after scrolling down a long list, the other window starts right under the tab bar
            requestAnimationFrame(() => {
              const bar = tabsRef.current?.getBoundingClientRect()
              const panel = document.getElementById(`panel-${next}`)?.getBoundingClientRect()
              if (bar && panel && panel.top < bar.bottom) window.scrollBy({ top: panel.top - bar.bottom - 4 })
            })
          }}
        />
      </div>

      <div id="panel-ingredients" role="tabpanel" aria-labelledby="tab-ingredients" hidden={tab !== 'ingredients'}>
      <IngredientChecklist
        recipeId={recipe.id}
        ingredients={factor === 1 ? recipe.ingredients : recipe.ingredients.map((i) => scaleIngredient(i, factor))}
        scaler={recipe.ingredients.length > 0 ? <ServingsScale base={recipe.servings ?? null} factor={factor} onChange={setFactor} /> : undefined}
        initialChecked={recipe.checked}
        mode={unitMode}
        controls={canConvert(recipe.ingredients) ? <UnitToggle value={unitMode} onChange={setUnitMode} /> : undefined}
        footer={needsAi(recipe.ingredients, unitMode) ? <MeasureFill recipe={recipe} onSaved={setRecipe} /> : undefined}
      />
      </div>

      <section id="panel-steps" role="tabpanel" aria-labelledby="tab-steps" hidden={tab !== 'steps'}>
        {recipe.steps.length === 0 ? (
          <p className="muted">No steps listed.</p>
        ) : (
          <ol className="steps">
            {recipe.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        )}
      </section>

      <div className="row">
        <Link to={`/recipes/${recipe.id}/edit`} className="btn btn--primary">
          Edit
        </Link>
        <Link to={`/recipes/${recipe.id}/ai`} className="btn">
          <Sparkle aria-hidden="true" />
          Edit with AI
        </Link>
        <button type="button" className="btn btn--danger-ghost" onClick={() => setConfirmDelete(true)}>
          Delete
        </button>
        <button type="button" className="btn" onClick={() => setMenuOpen(true)}>
          <DotsThree aria-hidden="true" weight="bold" />
          More
        </button>
      </div>

      <RecipeActionsSheet recipe={menuOpen ? recipe : null} onClose={() => setMenuOpen(false)} showOpen={false} />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this recipe?"
        confirmLabel="Delete"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>
          “{recipe.title}” and its photos will be permanently removed from this browser. This can’t be undone unless you
          have a backup.
        </p>
      </ConfirmDialog>
    </article>
  )
}
