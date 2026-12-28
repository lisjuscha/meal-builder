import { useState, useRef } from 'react'
import { Star, Trash2, ShoppingCart, RotateCcw, Play } from 'lucide-react'
import type { Meal, Ingredient } from '../types'
import { MacroRing } from './MacroRing'
import { getNutritionRating } from '../utils/recipeGenerator'
import { CookingSession } from './CookingSession'

const TRAFFIC_LABEL = { green: 'Ausgewogen', yellow: 'Okay', red: 'Verbesserungswürdig' }
const TRAFFIC_COLORS = { green: 'text-[#9BA86B] bg-[#9BA86B]/15 dark:bg-[#9BA86B]/20', yellow: 'text-[var(--accent-text)] bg-[#F4A971]/15 dark:bg-[#F4A971]/20', red: 'text-[#CB5A47] bg-[#CB5A47]/15 dark:bg-[#CB5A47]/20' }

interface Props {
  meal: Meal
  ingredients: Ingredient[]
  onClose: () => void
  onDelete: () => void
  onUpdate: (meal: Meal) => void
  onAddToShopping: (meal: Meal) => void
  onReuse: () => void
}

export function MealDetailModal({ meal, ingredients, onClose, onDelete, onUpdate, onAddToShopping, onReuse }: Props) {
  const [rating, setRating] = useState(meal.rating)
  const [note, setNote] = useState(meal.note)
  const [cooking, setCooking] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const startX = useRef(0)
  const startY = useRef(0)
  const ingMap = new Map(ingredients.map(i => [i.id, i]))
  const recipe = meal.generatedRecipe
  const trafficRating = recipe ? getNutritionRating(recipe, meal.mealType) : null

  function save() {
    onUpdate({ ...meal, rating, note })
  }

  if (cooking && recipe) {
    return <CookingSession recipe={recipe} onClose={() => setCooking(false)} />
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mahlzeit-Details"
      className="fixed inset-0 bg-[var(--surface)] dark:bg-[var(--bg)] z-50 flex flex-col"
      style={{ paddingTop: 'calc(var(--safe-top) + 8px)' }}
      onTouchStart={e => { if (e.touches[0].clientX < 50) { startX.current = e.touches[0].clientX; startY.current = e.touches[0].clientY } else { startX.current = -1 } }}
      onTouchEnd={e => { const dx = e.changedTouches[0].clientX - startX.current; const dy = Math.abs(e.changedTouches[0].clientY - startY.current); if (startX.current >= 0 && dx > 80 && dx > dy) onClose() }}
    >
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={onClose} className="text-[var(--muted)] font-medium text-sm">← Zurück</button>
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button onClick={() => setConfirmDelete(false)} className="text-[var(--muted)] text-sm font-medium px-2 py-1">Abbrechen</button>
              <button onClick={onDelete} className="text-[#CB5A47] text-sm font-semibold px-2 py-1">Löschen?</button>
            </div>
          ) : (
            <button onClick={() => setConfirmDelete(true)} aria-label="Mahlzeit löschen" className="text-[#CB5A47] p-2 -mr-2"><Trash2 size={18} /></button>
          )}
        </div>

        {recipe ? (
          <>
            <h2 className="text-xl font-bold mb-1">{recipe.title}</h2>
            <p className="text-sm text-[var(--muted)] mb-3">{meal.mealType} · {new Date(meal.createdAt).toLocaleDateString('de')}</p>

            {trafficRating && (
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium mb-4 ${TRAFFIC_COLORS[trafficRating]}`}>
                ● {TRAFFIC_LABEL[trafficRating]}
              </span>
            )}

            <div className="mb-4">
              <MacroRing proteinG={recipe.totalProtein} carbsG={recipe.totalCarbs} fatG={recipe.totalFat} />
            </div>

            <div className="text-sm text-[var(--muted)] mb-4 flex gap-4">
              <span>🔥 {Math.round(recipe.totalCalories)} kcal pro Portion{meal.portionCount > 1 ? ` · gesamt ${Math.round(recipe.totalCalories * meal.portionCount)}` : ''}</span>
              <span>⏱ {recipe.estimatedTimeMinutes} min</span>
              <span>🍽 {meal.portionCount} {meal.portionCount === 1 ? 'Portion' : 'Portionen'}</span>
            </div>

            <button
              onClick={() => setCooking(true)}
              className="w-full bg-[#DD7057] text-[#272233] rounded-xl py-3 font-semibold flex items-center justify-center gap-2 mb-4"
            >
              <Play size={16} /> Kochsession starten
            </button>

            <h3 className="font-semibold mb-2">Zubereitung</h3>
            <ol className="space-y-2 mb-6">
              {recipe.steps.map((step, i) => (
                <li key={step.id} className="flex gap-3 text-sm">
                  <span className="w-5 h-5 rounded-full bg-[#DD7057] text-[#272233] flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                  <span className="pt-0.5">{step.text}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold mb-1">Meal</h2>
            <p className="text-sm text-[var(--muted)] mb-4">{meal.mealType} · {new Date(meal.createdAt).toLocaleDateString('de')}</p>
          </>
        )}

        {/* Ingredients */}
        <h3 className="font-semibold mb-2">Zutaten</h3>
        <div className="bg-[var(--surface2)] dark:bg-[var(--surface)] rounded-xl overflow-hidden mb-6">
          {meal.ingredientEntries.map((entry, i) => {
            const ing = ingMap.get(entry.ingredientId)
            return (
              <div key={i} className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border)] dark:border-[var(--border)] last:border-b-0 text-sm">
                <span>{ing?.name ?? entry.ingredientId}</span>
                <span className="text-[var(--muted)]">{Math.round(entry.amountGrams)} g</span>
              </div>
            )
          })}
        </div>

        {/* Rating */}
        <h3 className="font-semibold mb-2">Bewertung</h3>
        <div className="flex gap-2 mb-3">
          {[1, 2, 3, 4, 5].map(n => (
            <button key={n} onClick={() => setRating(n)}>
              <Star size={28} className={n <= rating ? 'text-[var(--accent-text)] fill-[#F4A971]' : 'text-[var(--muted)]'} />
            </button>
          ))}
        </div>
        <textarea
          className="w-full border border-[var(--border)] dark:border-[var(--border)] rounded-xl px-4 py-3 text-sm bg-transparent mb-4 resize-none"
          rows={3}
          placeholder="Notiz (optional)"
          value={note}
          onChange={e => setNote(e.target.value)}
        />
        <button onClick={save} className="w-full bg-[#DD7057] text-[#272233] rounded-xl py-3 font-semibold mb-3">
          Speichern
        </button>

        <div className="flex gap-2">
          <button onClick={() => onAddToShopping(meal)} className="flex-1 bg-[var(--surface2)] dark:bg-[var(--surface2)] rounded-xl py-3 text-sm font-medium flex items-center justify-center gap-2">
            <ShoppingCart size={15} /> Einkaufsliste
          </button>
          <button onClick={onReuse} className="flex-1 bg-[var(--surface2)] dark:bg-[var(--surface2)] rounded-xl py-3 text-sm font-medium flex items-center justify-center gap-2">
            <RotateCcw size={15} /> Wiederholen
          </button>
        </div>
      </div>
    </div>
  )
}
