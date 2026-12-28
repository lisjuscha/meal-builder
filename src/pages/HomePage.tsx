import { useMemo, useState } from 'react'
import { Droplets, AlertTriangle, ChevronRight, Trash2, Refrigerator, Calendar } from 'lucide-react'
import type { Meal, MealTemplate, Ingredient } from '../types'
import { MacroRing } from '../components/MacroRing'
import { getNutritionRating } from '../utils/recipeGenerator'
import { todayKey, localDayOf } from '../utils'
import { MealDetailModal } from '../components/MealDetailModal'

const TRAFFIC_COLORS = { green: 'bg-[#9BA86B]', yellow: 'bg-[#F4A971]', red: 'bg-[#CB5A47]' }

interface Props {
  meals: Meal[]
  templates: MealTemplate[]
  ingredients: Ingredient[]
  dailyKcalGoal: number
  proteinGoalG: number
  carbsGoalG: number
  fatGoalG: number
  waterGoalMl: number
  onRemoveMeal: (id: string) => void
  onRemoveTemplate: (id: string) => void
  onOpenBuilder: (preload?: { entries: { ingredientId: string; amountGrams: number }[] }) => void
  onUpdateMeal: (meal: Meal) => void
  onAddToShopping: (meal: Meal) => void
  onOpenFridge: () => void
  onOpenPlan: () => void
}

export function HomePage({ meals, templates, ingredients, dailyKcalGoal, proteinGoalG, carbsGoalG, fatGoalG, waterGoalMl, onRemoveMeal, onRemoveTemplate, onOpenBuilder, onUpdateMeal, onAddToShopping, onOpenFridge, onOpenPlan }: Props) {
  const [waterMl, setWaterMl] = useState<number>(() => {
    const saved = localStorage.getItem('water')
    if (!saved) return 0
    const { date, ml } = JSON.parse(saved)
    return date === todayKey() ? ml : 0
  })
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null)

  function addWater(ml: number) {
    const next = Math.min(waterMl + ml, waterGoalMl * 2)
    setWaterMl(next)
    localStorage.setItem('water', JSON.stringify({ date: todayKey(), ml: next }))
  }

  const todaysMeals = useMemo(() => meals.filter(m => localDayOf(m.createdAt) === todayKey()), [meals])

  const totals = useMemo(() => todaysMeals.reduce(
    (acc, meal) => {
      // Stored recipe values are per portion; the day total is what was eaten,
      // so scale by the meal's portion count.
      const n = meal.portionCount || 1
      const kcal = (meal.generatedRecipe?.totalCalories ?? 0) * n
      const p = (meal.generatedRecipe?.totalProtein ?? 0) * n
      const c = (meal.generatedRecipe?.totalCarbs ?? 0) * n
      const f = (meal.generatedRecipe?.totalFat ?? 0) * n
      return { kcal: acc.kcal + kcal, protein: acc.protein + p, carbs: acc.carbs + c, fat: acc.fat + f }
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  ), [todaysMeals])

  const ingMap = useMemo(() => new Map(ingredients.map(i => [i.id, i])), [ingredients])

  const balanceHint = useMemo(() => {
    if (todaysMeals.length === 0) return null
    const cats = new Set(todaysMeals.flatMap(m => m.ingredientEntries.map(e => ingMap.get(e.ingredientId)?.category)))
    if (!cats.has('Gemüse') && !cats.has('Obst')) return 'Heute noch kein Gemüse oder Obst'
    if (!cats.has('Protein')) return 'Heute noch keine Proteinquelle'
    return null
  }, [todaysMeals, ingMap])

  const progress = Math.min(totals.kcal / Math.max(dailyKcalGoal, 1), 1)

  function mealTitle(m: Meal) {
    return m.generatedRecipe?.title?.trim() || new Date(m.createdAt).toLocaleTimeString('de', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div>
      <div
        className="sticky top-0 z-10 bg-[var(--bg)] dark:bg-[var(--bg)] px-4 pb-3"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="pt-2">
          <h1 className="text-xl font-bold">Heute</h1>
        </div>
      </div>
      <div className="px-4 pb-6 space-y-4">
      {/* Today summary */}
      <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="font-bold text-base">Heute</span>
          <span className="text-sm text-[var(--muted)]">{Math.round(totals.kcal)} / {dailyKcalGoal} kcal</span>
        </div>
        <div className="w-full h-2 bg-[var(--surface2)] dark:bg-[var(--surface2)] rounded-full overflow-hidden mb-3">
          <div className={`h-full rounded-full transition-all ${progress >= 1 ? 'bg-[#9BA86B]' : 'bg-[#DD7057]'}`} style={{ width: `${progress * 100}%` }} />
        </div>
        {totals.protein + totals.carbs + totals.fat > 0 && (
          <MacroRing proteinG={totals.protein} carbsG={totals.carbs} fatG={totals.fat} size={100} />
        )}
        {(proteinGoalG > 0 || carbsGoalG > 0 || fatGoalG > 0) && totals.protein + totals.carbs + totals.fat > 0 && (
          <div className="mt-3 pt-3 border-t border-[var(--border)] dark:border-[var(--border)] space-y-1.5">
            {proteinGoalG > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="w-14 text-[var(--muted)] shrink-0">Protein</span>
                <div className="flex-1 h-1.5 bg-[var(--surface2)] dark:bg-[var(--surface2)] rounded-full overflow-hidden">
                  <div className="h-full bg-[#6C8CA6] rounded-full transition-all" style={{ width: `${Math.min(totals.protein / proteinGoalG, 1) * 100}%` }} />
                </div>
                <span className="w-16 text-right text-[var(--muted)] shrink-0">{Math.round(totals.protein)}/{proteinGoalG}g</span>
              </div>
            )}
            {carbsGoalG > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="w-14 text-[var(--muted)] shrink-0">Carbs</span>
                <div className="flex-1 h-1.5 bg-[var(--surface2)] dark:bg-[var(--surface2)] rounded-full overflow-hidden">
                  <div className="h-full bg-[#F4A971] rounded-full transition-all" style={{ width: `${Math.min(totals.carbs / carbsGoalG, 1) * 100}%` }} />
                </div>
                <span className="w-16 text-right text-[var(--muted)] shrink-0">{Math.round(totals.carbs)}/{carbsGoalG}g</span>
              </div>
            )}
            {fatGoalG > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="w-14 text-[var(--muted)] shrink-0">Fett</span>
                <div className="flex-1 h-1.5 bg-[var(--surface2)] dark:bg-[var(--surface2)] rounded-full overflow-hidden">
                  <div className="h-full bg-[#CB5A47] rounded-full transition-all" style={{ width: `${Math.min(totals.fat / fatGoalG, 1) * 100}%` }} />
                </div>
                <span className="w-16 text-right text-[var(--muted)] shrink-0">{Math.round(totals.fat)}/{fatGoalG}g</span>
              </div>
            )}
          </div>
        )}
        {balanceHint && (
          <div className="flex items-center gap-2 mt-3 text-xs text-[var(--accent-text)] dark:text-[var(--accent-text)]">
            <AlertTriangle size={13} /> {balanceHint}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => onOpenBuilder()} className="bg-[#DD7057] text-[#272233] rounded-xl py-3 text-xs font-semibold flex flex-col items-center gap-1">
          <ChevronRight size={18} /> Neues Meal
        </button>
        <button onClick={onOpenFridge} className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl py-3 text-xs font-medium flex flex-col items-center gap-1 text-[var(--muted)] dark:text-[var(--text)]">
          <Refrigerator size={18} /> Was hab ich?
        </button>
      </div>
      <button onClick={onOpenPlan} className="w-full bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl py-3 text-sm font-medium flex items-center justify-center gap-2 text-[var(--muted)] dark:text-[var(--text)]">
        <Calendar size={16} /> Mahlzeitenplan
      </button>
      <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#6C8CA6]">
            <Droplets size={18} />
            <span className="font-medium text-sm">{waterMl} / {waterGoalMl} ml</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => addWater(250)} className="px-3 py-1.5 rounded-xl bg-[#6C8CA6]/15 dark:bg-[#6C8CA6]/20 text-[#6C8CA6] dark:text-[#6C8CA6] text-sm font-medium">+250</button>
            <button onClick={() => addWater(500)} className="px-3 py-1.5 rounded-xl bg-[#6C8CA6]/15 dark:bg-[#6C8CA6]/20 text-[#6C8CA6] dark:text-[#6C8CA6] text-sm font-medium">+500</button>
          </div>
        </div>
        <div className="w-full h-1.5 bg-[#6C8CA6]/15 dark:bg-[#6C8CA6]/20 rounded-full mt-3 overflow-hidden">
          <div className="h-full bg-[#6C8CA6] rounded-full" style={{ width: `${Math.min(waterMl / waterGoalMl, 1) * 100}%` }} />
        </div>
      </div>

      {/* Templates */}
      {templates.length > 0 && (
        <div>
          <h2 className="font-semibold text-sm text-[var(--muted)] dark:text-[var(--muted)] mb-2 px-1">Vorlagen</h2>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {templates.map(t => (
              <div key={t.id} className="shrink-0 w-28 bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-3">
                <div className="text-xs font-semibold leading-tight mb-1 line-clamp-2 text-[var(--accent-text)]">{t.title || t.mealType}</div>
                <div className="text-[10px] text-[var(--muted)] mb-2">{t.mealType} · {t.ingredientEntries.length} Zutaten</div>
                <div className="flex gap-1">
                  <button
                    onClick={() => onOpenBuilder({ entries: t.ingredientEntries })}
                    className="flex-1 text-[10px] bg-[#DD7057] text-[#272233] rounded-lg py-1 font-medium"
                  >Benutzen</button>
                  <button onClick={() => onRemoveTemplate(t.id)} className="text-[var(--muted)] dark:text-[var(--muted)] px-1">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Today's meals */}
      <div>
        <h2 className="font-semibold text-sm text-[var(--muted)] dark:text-[var(--muted)] mb-2 px-1">Bisherige Meals</h2>
        {meals.length === 0 ? (
          <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-6 text-center text-sm text-[var(--muted)]">
            Noch keine Meals gespeichert
          </div>
        ) : (
          <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl overflow-hidden">
            {meals.map((meal, i) => {
              const rating = meal.generatedRecipe ? getNutritionRating(meal.generatedRecipe, meal.mealType) : null
              return (
                <button
                  key={meal.id}
                  onClick={() => setSelectedMeal(meal)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left ${i < meals.length - 1 ? 'border-b border-[var(--border)] dark:border-[var(--border)]' : ''}`}
                >
                  {rating && <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${TRAFFIC_COLORS[rating]}`} />}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{mealTitle(meal)}</div>
                    <div className="text-xs text-[var(--muted)]">{meal.mealType} · {new Date(meal.createdAt).toLocaleDateString('de')}</div>
                  </div>
                  {meal.rating > 0 && (
                    <div className="flex items-center gap-0.5 text-[var(--accent-text)] text-xs">
                      ★ {meal.rating}
                    </div>
                  )}
                  <ChevronRight size={16} className="text-[var(--muted)] shrink-0" />
                </button>
              )
            })}
          </div>
        )}
      </div>

      {selectedMeal && (
        <MealDetailModal
          meal={selectedMeal}
          ingredients={ingredients}
          onClose={() => setSelectedMeal(null)}
          onDelete={() => { onRemoveMeal(selectedMeal.id); setSelectedMeal(null) }}
          onUpdate={onUpdateMeal}
          onAddToShopping={onAddToShopping}
          onReuse={() => { onOpenBuilder({ entries: selectedMeal.ingredientEntries }); setSelectedMeal(null) }}
        />
      )}
      </div>
    </div>
  )
}
