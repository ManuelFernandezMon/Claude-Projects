export type RecipeTab = 'ingredients' | 'steps'

interface Props {
  value: RecipeTab
  onChange: (tab: RecipeTab) => void
}

const TABS: { value: RecipeTab; label: string }[] = [
  { value: 'ingredients', label: 'Ingredients' },
  { value: 'steps', label: 'Instructions' },
]

/** Two windows of a recipe: what to gather and what to do. Arrow keys move between them. */
export function RecipeTabs({ value, onChange }: Props) {
  return (
    <div className="tabs" role="tablist" aria-label="Recipe">
      {TABS.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          id={`tab-${t.value}`}
          aria-selected={value === t.value}
          aria-controls={`panel-${t.value}`}
          tabIndex={value === t.value ? 0 : -1}
          className={`tabs__tab${value === t.value ? ' tabs__tab--on' : ''}`}
          onClick={() => onChange(t.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault()
              const next = TABS[value === 'ingredients' ? 1 : 0].value
              onChange(next)
              requestAnimationFrame(() => document.getElementById(`tab-${next}`)?.focus())
            }
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
