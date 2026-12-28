import { useMemo, useState } from 'react'
import type { Meal, Ingredient } from '../types'
import { isoDate, localDayOf } from '../utils'

interface Props { meals: Meal[]; ingredients: Ingredient[] }

type Metric = 'kcal' | 'protein' | 'fiber'

const METRIC_LABELS: Record<Metric, string> = { kcal: 'Kalorien', protein: 'Protein', fiber: 'Ballaststoffe' }

export function TrendsPage({ meals, ingredients }: Props) {
  const [metric, setMetric] = useState<Metric>('kcal')
  const ingMap = useMemo(() => new Map(ingredients.map(i => [i.id, i])), [ingredients])

  const days = useMemo(() => {
    const result: { date: string; label: string; value: number; meals: Meal[] }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = isoDate(d)
      const label = d.toLocaleDateString('de', { weekday: 'short' })
      const dayMeals = meals.filter(m => localDayOf(m.createdAt) === key)
      const value = dayMeals.reduce((sum, m) => {
        // Recipe values are per portion → scale by portion count for day totals.
        const n = m.portionCount || 1
        if (metric === 'kcal') return sum + (m.generatedRecipe?.totalCalories ?? 0) * n
        if (metric === 'protein') return sum + (m.generatedRecipe?.totalProtein ?? 0) * n
        return sum + (m.generatedRecipe?.totalFiber ?? 0) * n
      }, 0)
      result.push({ date: key, label, value, meals: dayMeals })
    }
    return result
  }, [meals, metric])

  const maxVal = Math.max(...days.map(d => d.value), 1)
  const avgKcal = days.reduce((s, d) => s + (meals.filter(m => localDayOf(m.createdAt) === d.date).reduce((a, m) => a + (m.generatedRecipe?.totalCalories ?? 0) * (m.portionCount || 1), 0)), 0) / 7
  const totalMeals = meals.filter(m => days.some(d => localDayOf(m.createdAt) === d.date)).length
  const bestMeal = meals.filter(m => m.rating > 0).sort((a, b) => b.rating - a.rating)[0]

  const coveredCategories = useMemo(() => {
    const weekMeals = meals.filter(m => days.some(d => localDayOf(m.createdAt) === d.date))
    const cats = new Set(weekMeals.flatMap(m => m.ingredientEntries.map(e => ingMap.get(e.ingredientId)?.category).filter(Boolean)))
    return cats.size
  }, [meals, days, ingMap])

  return (
    <div>
      <div
        className="sticky top-0 z-10 bg-[var(--bg)] dark:bg-[var(--bg)] px-4 pb-3"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="pt-2">
          <h1 className="text-xl font-bold">Wochenrückblick</h1>
        </div>
      </div>
      <div className="px-4 pb-6 space-y-4">

      {/* Metric toggle */}
      <div className="flex gap-2">
        {(Object.keys(METRIC_LABELS) as Metric[]).map(m => (
          <button key={m} onClick={() => setMetric(m)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${metric === m ? 'bg-[#DD7057] text-[#272233]' : 'bg-[var(--surface2)] dark:bg-[var(--surface2)] text-[var(--muted)]'}`}>
            {METRIC_LABELS[m]}
          </button>
        ))}
      </div>

      {/* Bar chart */}
      <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-4">
        <div className="flex items-end gap-2 h-32">
          {days.map(day => (
            <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex items-end justify-center" style={{ height: '100px' }}>
                <div
                  className="w-full max-w-8 bg-[#F4A971] rounded-t-md transition-all"
                  style={{ height: `${(day.value / maxVal) * 100}%`, minHeight: day.value > 0 ? '4px' : '0' }}
                />
              </div>
              <span className="text-[10px] text-[var(--muted)]">{day.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-3 text-center">
          <div className="text-xl font-bold text-[#CB5A47]">{totalMeals}</div>
          <div className="text-xs text-[var(--muted)] mt-0.5">Meals</div>
        </div>
        <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-3 text-center">
          <div className="text-xl font-bold text-[var(--accent-text)]">{Math.round(avgKcal)}</div>
          <div className="text-xs text-[var(--muted)] mt-0.5">Ø kcal/Tag</div>
        </div>
        <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-3 text-center">
          <div className="text-xl font-bold text-[#9BA86B]">{coveredCategories}</div>
          <div className="text-xs text-[var(--muted)] mt-0.5">Kategorien</div>
        </div>
      </div>

      {/* Best meal */}
      {bestMeal && (
        <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-4">
          <div className="text-xs text-[var(--muted)] mb-1">Bestes Meal der Woche</div>
          <div className="font-semibold">{bestMeal.generatedRecipe?.title ?? 'Meal'}</div>
          <div className="flex items-center gap-1 text-[var(--accent-text)] text-sm mt-1">
            {'★'.repeat(bestMeal.rating)}
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
