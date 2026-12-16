import { useState, useMemo } from 'react'
import { ChevronDown, ChevronUp, RotateCcw, Check, Flame, Clock, Star, BookmarkPlus } from 'lucide-react'
import type { Ingredient, IngredientCategory, SelectedEntry, CookingStyle, MealType, MealTemplate } from '../types'
import { generateRecipe } from '../utils/recipeGenerator'
import { getHealthTags, isInSeason, isCycleRecommended } from '../utils'
import { MacroRing } from './MacroRing'

const CATEGORIES: IngredientCategory[] = ['Protein', 'Kohlenhydrate', 'Gemüse', 'Obst', 'Milchprodukt', 'Fett', 'Gewürz']
const STYLES: CookingStyle[] = ['Klassisch', 'Asiatisch', 'Mediterran']
const MEAL_TYPES: MealType[] = ['Frühstück', 'Mittagessen', 'Abendessen', 'Snack']

interface Props {
  ingredients: Ingredient[]
  initialEntries?: SelectedEntry[]
  initialMealType?: MealType
  initialStyle?: CookingStyle
  cycleEnabled?: boolean
  cyclePhase?: string
  dietaryRestrictions?: string[]
  onSave: (entries: SelectedEntry[], mealType: MealType, portionCount: number, style: CookingStyle) => void
  onSaveTemplate: (template: Omit<MealTemplate, 'id' | 'createdAt'>) => void
}

export function MealBuilder({ ingredients, initialEntries = [], initialMealType = 'Mittagessen', initialStyle, cycleEnabled, cyclePhase, dietaryRestrictions, onSave, onSaveTemplate }: Props) {
  const [selected, setSelected] = useState<SelectedEntry[]>(initialEntries)
  const [mealType, setMealType] = useState<MealType>(initialMealType)
  const [portionCount, setPortionCount] = useState(1)
  const [style, setStyle] = useState<CookingStyle>(initialStyle ?? 'Klassisch')
  const [openCat, setOpenCat] = useState<IngredientCategory | null>('Protein')
  const [showRecipe, setShowRecipe] = useState(false)
  const [templateTitle, setTemplateTitle] = useState('')
  const [showTemplateSave, setShowTemplateSave] = useState(false)
  const [search, setSearch] = useState('')
  const [editingGramId, setEditingGramId] = useState<string | null>(null)
  const [editingGramValue, setEditingGramValue] = useState('')

  const recipe = useMemo(() => {
    if (selected.length === 0) return null
    return generateRecipe(selected, portionCount, style, mealType)
  }, [selected, portionCount, style, mealType])

  function toggleIngredient(ing: Ingredient) {
    setSelected(prev => {
      const exists = prev.find(e => e.ingredient.id === ing.id)
      if (exists) return prev.filter(e => e.ingredient.id !== ing.id)
      return [...prev, { ingredient: ing, amountGrams: ing.defaultAmountGrams }]
    })
  }

  function updateAmount(id: string, amount: number) {
    setSelected(prev => prev.map(e => e.ingredient.id === id ? { ...e, amountGrams: Math.max(0, amount) } : e))
  }

  function startGramEdit(id: string, current: number) {
    setEditingGramId(id)
    setEditingGramValue(String(Math.round(current)))
  }

  function commitGramEdit() {
    if (editingGramId) {
      const v = Math.max(0, Math.round(Number(editingGramValue) || 0))
      if (v > 0) updateAmount(editingGramId, v)
      setEditingGramId(null)
      setEditingGramValue('')
    }
  }

  function cycleStyle() {
    setStyle(prev => {
      const idx = STYLES.indexOf(prev)
      return STYLES[(idx + 1) % STYLES.length]
    })
  }

  const byCategory = useMemo(() => {
    const map = new Map<IngredientCategory, Ingredient[]>()
    for (const cat of CATEGORIES) map.set(cat, [])
    for (const ing of ingredients) {
      map.get(ing.category)?.push(ing)
    }
    for (const [, ings] of map) {
      ings.sort((a, b) => (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0))
    }
    return map
  }, [ingredients])

  const filteredIngredients = useMemo(() => {
    if (!search.trim()) return []
    const q = search.toLowerCase()
    return [...ingredients]
      .filter(i => i.name.toLowerCase().includes(q))
      .sort((a, b) => (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0))
  }, [ingredients, search])

  const totalKcal = selected.reduce((s, e) => s + e.ingredient.caloriesPer100g * e.amountGrams / 100, 0)
  const totalProtein = selected.reduce((s, e) => s + e.ingredient.proteinPer100g * e.amountGrams / 100, 0)
  const totalCarbs = selected.reduce((s, e) => s + e.ingredient.carbsPer100g * e.amountGrams / 100, 0)
  const totalFat = selected.reduce((s, e) => s + e.ingredient.fatPer100g * e.amountGrams / 100, 0)

  function renderGramControl(ing: Ingredient, entry: SelectedEntry | undefined) {
    const grams = entry?.amountGrams ?? 0
    const isStk = ing.unit === 'stk' && ing.gramsPerUnit

    if (isStk) {
      const count = Math.max(1, Math.round(grams / ing.gramsPerUnit!))
      return (
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => updateAmount(ing.id, Math.max(ing.gramsPerUnit!, (count - 1) * ing.gramsPerUnit!))} className="w-7 h-7 rounded-full bg-[var(--surface2)] dark:bg-[var(--surface2)] flex items-center justify-center text-sm font-bold">−</button>
          <span className="w-14 text-center text-xs font-semibold text-[var(--accent-text)]">{count} Stk.</span>
          <button onClick={() => updateAmount(ing.id, (count + 1) * ing.gramsPerUnit!)} className="w-7 h-7 rounded-full bg-[var(--surface2)] dark:bg-[var(--surface2)] flex items-center justify-center text-sm font-bold">+</button>
        </div>
      )
    }

    return (
      <div className="flex items-center gap-1 shrink-0">
        <button onClick={() => updateAmount(ing.id, grams - 25)} className="w-7 h-7 rounded-full bg-[var(--surface2)] dark:bg-[var(--surface2)] flex items-center justify-center text-sm font-bold">−</button>
        {editingGramId === ing.id ? (
          <input
            type="number"
            inputMode="decimal"
            value={editingGramValue}
            onChange={e => setEditingGramValue(e.target.value)}
            onBlur={commitGramEdit}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
            autoFocus
            className="w-14 text-center font-semibold border border-[#DD7057] rounded-lg px-1 bg-[var(--surface)] dark:bg-[var(--surface2)]"
          />
        ) : (
          <button
            onClick={() => startGramEdit(ing.id, grams)}
            className="w-14 text-center text-xs font-semibold text-[var(--accent-text)] underline underline-offset-2"
          >
            {Math.round(grams)}g
          </button>
        )}
        <button onClick={() => updateAmount(ing.id, grams + 25)} className="w-7 h-7 rounded-full bg-[var(--surface2)] dark:bg-[var(--surface2)] flex items-center justify-center text-sm font-bold">+</button>
      </div>
    )
  }

  function renderIngredientRow(ing: Ingredient) {
    const entry = selected.find(e => e.ingredient.id === ing.id)
    const isSelected = !!entry
    const tags = getHealthTags(ing)
    const seasonal = isInSeason(ing.name)
    const isCycleRec = cycleEnabled && cyclePhase ? isCycleRecommended(ing.name, cyclePhase) : false
    return (
      <div key={ing.id} className={`px-4 py-2.5 border-b border-[var(--border)] dark:border-[var(--border)] last:border-b-0 ${isSelected ? 'bg-[#DD7057]/15 dark:bg-[#DD7057]/20' : ''}`}>
        <div className="flex items-center gap-3">
          <button
            onClick={() => toggleIngredient(ing)}
            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'bg-[#DD7057] border-[#DD7057]' : 'border-[var(--border)] dark:border-[var(--border)]'}`}
          >
            {isSelected && <Check size={12} className="text-[#272233]" />}
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-sm font-medium">{ing.name}</span>
              {ing.isFavorite && <span className="text-[var(--accent-text)] text-xs">★</span>}
              {seasonal && <span className="text-sm">🍃</span>}
              {dietaryRestrictions && ing.allergens?.some(a => dietaryRestrictions.includes(a)) && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium bg-[#CB5A47]/15 text-[#CB5A47] dark:bg-[#CB5A47]/20 dark:text-[#CB5A47]">
                  ⚠ {ing.allergens!.filter(a => dietaryRestrictions.includes(a)).join(', ')}
                </span>
              )}
              {isCycleRec && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200">♥ {cyclePhase}</span>
              )}
              {!isCycleRec && tags.map(tag => (
                <span key={tag.label} className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${tag.color}`}>{tag.label}</span>
              ))}
            </div>
            <span className="text-xs text-[var(--muted)]">{ing.category} · {Math.round(ing.caloriesPer100g)} kcal/100g</span>
          </div>
          {isSelected && renderGramControl(ing, entry)}
        </div>
      </div>
    )
  }

  return (
    <div className="pb-4">
      {/* Meal type */}
      <div className="px-4 pt-4 pb-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {MEAL_TYPES.map(t => (
            <button key={t} onClick={() => setMealType(t)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                mealType === t ? 'bg-[#DD7057] text-[#272233]' : 'bg-[var(--surface2)] dark:bg-[var(--surface2)] text-[var(--muted)] dark:text-[var(--text)]'
              }`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Ingredient picker */}
      <div className="px-4 pb-2">
        <div className="relative">
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Zutat suchen…"
            className="w-full border border-[var(--border)] dark:border-[var(--border)] rounded-xl px-4 py-2.5 bg-[var(--surface)] dark:bg-[var(--surface)] placeholder-[var(--muted)]"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] text-sm">✕</button>
          )}
        </div>
      </div>

      {search.trim() ? (
        <div className="px-4">
          {filteredIngredients.length === 0 ? (
            <div className="text-center text-sm text-[var(--muted)] py-8">Keine Zutaten gefunden</div>
          ) : (
            <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl overflow-hidden">
              {filteredIngredients.map(ing => renderIngredientRow(ing))}
            </div>
          )}
        </div>
      ) : (
      <div className="px-4 space-y-2">
        {CATEGORIES.map(cat => {
          const catIngredients = byCategory.get(cat) ?? []
          const isOpen = openCat === cat
          const selectedInCat = selected.filter(e => e.ingredient.category === cat).length
          return (
            <div key={cat} className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenCat(isOpen ? null : cat)}
                className="w-full flex items-center justify-between px-4 py-3"
              >
                <span className="font-semibold text-sm">
                  {cat}
                  {selectedInCat > 0 && (
                    <span className="ml-2 text-xs bg-[#DD7057]/15 text-[var(--accent-text)] dark:bg-[#DD7057]/20 dark:text-[var(--accent-text)] px-2 py-0.5 rounded-full">
                      {selectedInCat}
                    </span>
                  )}
                </span>
                {isOpen ? <ChevronUp size={16} className="text-[var(--muted)]" /> : <ChevronDown size={16} className="text-[var(--muted)]" />}
              </button>
              {isOpen && (
                <div className="border-t border-[var(--border)] dark:border-[var(--border)]">
                  {catIngredients.map(ing => renderIngredientRow(ing))}
                </div>
              )}
            </div>
          )
        })}
      </div>
      )}

      {/* Live macros */}
      {selected.length > 0 && (
        <div className="mx-4 mt-4 bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="font-semibold text-sm">Nährwerte (live)</span>
            <div className="flex items-center gap-1 text-sm text-[var(--muted)]">
              <Flame size={14} className="text-[var(--accent-text)]" />
              {Math.round(totalKcal)} kcal
            </div>
          </div>
          <MacroRing proteinG={totalProtein} carbsG={totalCarbs} fatG={totalFat} size={100} />

          {/* Portions */}
          <div className="flex items-center gap-3 mt-3 pt-3 border-t border-[var(--border)] dark:border-[var(--border)]">
            <span className="text-sm text-[var(--muted)]">Portionen</span>
            <div className="flex items-center gap-2 ml-auto">
              <button onClick={() => setPortionCount(p => Math.max(1, p - 1))} className="w-7 h-7 rounded-full bg-[var(--surface2)] dark:bg-[var(--surface2)] flex items-center justify-center font-bold">−</button>
              <span className="w-6 text-center font-semibold">{portionCount}</span>
              <button onClick={() => setPortionCount(p => Math.min(6, p + 1))} className="w-7 h-7 rounded-full bg-[var(--surface2)] dark:bg-[var(--surface2)] flex items-center justify-center font-bold">+</button>
            </div>
          </div>
        </div>
      )}

      {/* Recipe actions */}
      {selected.length > 0 && (
        <div className="mx-4 mt-4 space-y-2">
          <div className="flex gap-2">
            <button
              onClick={() => setShowRecipe(true)}
              className="flex-1 bg-[#DD7057] text-[#272233] rounded-xl py-3 font-semibold flex items-center justify-center gap-2"
            >
              <Star size={16} /> Rezept generieren
            </button>
            <button
              onClick={cycleStyle}
              className="bg-[var(--surface2)] dark:bg-[var(--surface2)] rounded-xl px-4 py-3 font-semibold text-sm flex items-center gap-1"
              title={`Stil: ${style}`}
            >
              <RotateCcw size={16} /> {style}
            </button>
          </div>
          <button
            onClick={() => setShowTemplateSave(true)}
            className="w-full bg-[var(--surface2)] dark:bg-[var(--surface2)] rounded-xl py-3 font-medium text-sm flex items-center justify-center gap-2 text-[var(--muted)] dark:text-[var(--text)]"
          >
            <BookmarkPlus size={15} /> Als Vorlage speichern
          </button>
        </div>
      )}

      {/* Template save modal */}
      {showTemplateSave && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowTemplateSave(false)}>
          <div className="bg-[var(--surface)] dark:bg-[var(--surface)] w-full rounded-t-3xl p-6" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-4">Vorlage speichern</h3>
            <input
              className="w-full border border-[var(--border)] dark:border-[var(--border)] rounded-xl px-4 py-3 bg-transparent mb-4"
              placeholder="Name der Vorlage (optional)"
              value={templateTitle}
              onChange={e => setTemplateTitle(e.target.value)}
            />
            <button
              onClick={() => {
                onSaveTemplate({
                  title: templateTitle || recipe?.title || 'Vorlage',
                  mealType,
                  ingredientEntries: selected.map(e => ({ ingredientId: e.ingredient.id, amountGrams: e.amountGrams })),
                })
                setShowTemplateSave(false)
                setTemplateTitle('')
              }}
              className="w-full bg-[#DD7057] text-[#272233] rounded-xl py-3 font-semibold"
            >
              Speichern
            </button>
          </div>
        </div>
      )}

      {/* Recipe modal */}
      {showRecipe && recipe && (
        <div className="fixed inset-0 bg-[var(--surface)] dark:bg-[var(--bg)] z-50 overflow-y-auto">
          <div className="px-4 pb-4" style={{ paddingTop: 'calc(var(--safe-top) + 8px)' }}>
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => setShowRecipe(false)} className="text-[var(--muted)] font-medium text-sm">← Zurück</button>
              <span className="text-xs text-[var(--muted)] flex items-center gap-1"><Clock size={12} /> {recipe.estimatedTimeMinutes} min</span>
            </div>
            <h2 className="text-xl font-bold mb-1">{recipe.title}</h2>
            <p className="text-sm text-[var(--muted)] mb-4">{mealType} · {portionCount} {portionCount === 1 ? 'Portion' : 'Portionen'} · {Math.round(recipe.totalCalories)} kcal</p>
            <div className="mb-6">
              <MacroRing proteinG={recipe.totalProtein} carbsG={recipe.totalCarbs} fatG={recipe.totalFat} />
            </div>
            <h3 className="font-semibold mb-3">Zutaten</h3>
            <ul className="space-y-1 mb-6">
              {recipe.ingredientList.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-[var(--accent-text)] mt-0.5 shrink-0">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <h3 className="font-semibold mb-3">Zubereitung</h3>
            <ol className="space-y-3 mb-6">
              {recipe.steps.map((step, i) => (
                <li key={step.id} className="flex gap-3 text-sm">
                  <span className="w-6 h-6 rounded-full bg-[#DD7057] text-[#272233] flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                  <span className="pt-0.5">{step.text}</span>
                </li>
              ))}
            </ol>
            <button
              onClick={() => {
                onSave(selected, mealType, portionCount, style)
                setShowRecipe(false)
              }}
              className="w-full bg-[#DD7057] text-[#272233] rounded-xl py-3 font-bold text-base"
            >
              Meal speichern
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
