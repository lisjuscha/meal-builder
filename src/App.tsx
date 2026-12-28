import { useState, useMemo, useRef, useEffect } from 'react'
import { BottomNav } from './components/BottomNav'
import { MealBuilder } from './components/MealBuilder'
import { FridgePicker } from './components/FridgePicker'
import { RecipeImport } from './components/RecipeImport'
import { HomePage } from './pages/HomePage'
import { TrendsPage } from './pages/TrendsPage'
import { ShoppingPage } from './pages/ShoppingPage'
import { SettingsPage } from './pages/SettingsPage'
import { MealPlanPage } from './pages/MealPlanPage'
import { useAppData } from './hooks/useAppData'
import type { SelectedEntry, CookingStyle, MealType, MealTemplate, Meal, ShoppingListItem } from './types'
import { generateRecipe } from './utils/recipeGenerator'

type Tab = 'home' | 'trends' | 'shop' | 'settings'
type Overlay = 'fridge' | 'import' | 'plan' | 'builder' | null

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [builderPreload, setBuilderPreload] = useState<{ entries: { ingredientId: string; amountGrams: number }[]; style?: CookingStyle } | null>(null)
  const [dailyKcalGoal, setDailyKcalGoal] = useState(() => Number(localStorage.getItem('dailyKcalGoal') ?? 2000))
  const [proteinGoalG, setProteinGoalG] = useState(() => Number(localStorage.getItem('proteinGoalG') ?? 150))
  const [carbsGoalG, setCarbsGoalG] = useState(() => Number(localStorage.getItem('carbsGoalG') ?? 250))
  const [fatGoalG, setFatGoalG] = useState(() => Number(localStorage.getItem('fatGoalG') ?? 70))
  const [waterGoalMl, setWaterGoalMl] = useState(() => Number(localStorage.getItem('waterGoalMl') ?? 2000))
  const [cycleEnabled, setCycleEnabled] = useState(() => localStorage.getItem('cycleEnabled') === 'true')
  const [cyclePhase, setCyclePhase] = useState(() => localStorage.getItem('cyclePhase') ?? 'Follikulär')
  const [weekStartsOn, setWeekStartsOn] = useState<number>(() => {
    const v = localStorage.getItem('weekStartsOn')
    return v !== null ? Number(v) : 1
  })
  const [planDays, setPlanDays] = useState<number>(() => Number(localStorage.getItem('planDays') ?? 7))
  const [dietaryRestrictions, setDietaryRestrictions] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('dietaryRestrictions') ?? '[]') } catch { return [] }
  })

  const data = useAppData()
  const ingMap = useMemo(() => new Map(data.ingredients.map(i => [i.id, i])), [data.ingredients])

  // Ask the browser to keep IndexedDB from being evicted under storage pressure.
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  const builderInitialEntries: SelectedEntry[] = useMemo(() => {
    if (!builderPreload) return []
    return builderPreload.entries.flatMap(e => {
      const ing = ingMap.get(e.ingredientId)
      return ing ? [{ ingredient: ing, amountGrams: e.amountGrams }] : []
    })
  }, [builderPreload, ingMap])

  const swipeStartX = useRef(0)
  const swipeStartY = useRef(0)

  if (!data.ready) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-[var(--muted)] text-sm">Lädt…</div>
      </div>
    )
  }

  function handleSaveMeal(entries: SelectedEntry[], mealType: MealType, portionCount: number, style: CookingStyle) {
    const recipe = generateRecipe(entries, portionCount, style, mealType)
    const meal: Meal = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      mealType,
      ingredientEntries: entries.map(e => ({ ingredientId: e.ingredient.id, amountGrams: e.amountGrams })),
      generatedRecipe: recipe,
      portionCount,
      rating: 0,
      note: '',
    }
    data.saveMeal(meal)
    setBuilderPreload(null)
    setTab('home')
  }

  function handleSaveTemplate(t: Omit<MealTemplate, 'id' | 'createdAt'>) {
    data.saveTemplate({ ...t, id: crypto.randomUUID(), createdAt: new Date().toISOString() })
  }

  function handleOpenBuilder(preload?: { entries: { ingredientId: string; amountGrams: number }[]; style?: CookingStyle }) {
    setBuilderPreload(preload ?? null)
    setOverlay('builder')
  }

  function handleAddToShopping(meal: Meal) {
    const items: ShoppingListItem[] = meal.ingredientEntries.map(entry => ({
      id: crypto.randomUUID(),
      ingredientId: entry.ingredientId,
      amountGrams: entry.amountGrams * meal.portionCount,
      checked: false,
    }))
    data.addShoppingItems(items)
    setTab('shop')
  }

  function handleCycleToggle(v: boolean) {
    setCycleEnabled(v)
    localStorage.setItem('cycleEnabled', String(v))
  }

  function handleCyclePhaseChange(v: string) {
    setCyclePhase(v)
    localStorage.setItem('cyclePhase', v)
  }

  function handleWeekStartChange(v: number) {
    setWeekStartsOn(v)
    localStorage.setItem('weekStartsOn', String(v))
  }

  function handlePlanDaysChange(v: number) {
    setPlanDays(v)
    localStorage.setItem('planDays', String(v))
  }

  function handleDietaryRestrictionsChange(v: string[]) {
    setDietaryRestrictions(v)
    localStorage.setItem('dietaryRestrictions', JSON.stringify(v))
  }

  function onSwipeStart(e: React.TouchEvent) {
    swipeStartX.current = e.touches[0].clientX < 50 ? e.touches[0].clientX : -1
    swipeStartY.current = e.touches[0].clientY
  }
  function onSwipeEnd(e: React.TouchEvent, close: () => void) {
    if (swipeStartX.current < 0) return
    const dx = e.changedTouches[0].clientX - swipeStartX.current
    const dy = Math.abs(e.changedTouches[0].clientY - swipeStartY.current)
    if (dx > 80 && dx > dy) close()
  }

  return (
    <div className="max-w-md mx-auto h-dvh flex flex-col overflow-hidden bg-[var(--bg)] dark:bg-[var(--bg)]">
      {/* Overlays */}
      {overlay === 'fridge' && (
        <FridgePicker
          ingredients={data.ingredients}
          cycleEnabled={cycleEnabled}
          cyclePhase={cyclePhase}
          dietaryRestrictions={dietaryRestrictions}
          onConfirm={(entries, style) => handleOpenBuilder({ entries, style })}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'import' && (
        <RecipeImport
          ingredients={data.ingredients}
          onConfirm={entries => handleOpenBuilder({ entries })}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'plan' && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[var(--surface)] dark:bg-[var(--bg)]"
          style={{ paddingTop: 'calc(var(--safe-top) + 8px)' }}
          onTouchStart={onSwipeStart}
          onTouchEnd={e => onSwipeEnd(e, () => setOverlay(null))}
        >
          <MealPlanPage
            plannedMeals={data.plannedMeals}
            meals={data.meals}
            weekStartsOn={weekStartsOn}
            planDays={planDays}
            onAdd={data.savePlannedMeal}
            onRemove={data.removePlannedMeal}
            onResetPlan={data.clearPlannedMeals}
            onOpenBuilder={() => { setOverlay('builder') }}
            onClose={() => setOverlay(null)}
          />
        </div>
      )}
      {overlay === 'builder' && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[var(--bg)] dark:bg-[var(--bg)]"
          style={{ paddingTop: 'calc(var(--safe-top) + 8px)' }}
          onTouchStart={onSwipeStart}
          onTouchEnd={e => onSwipeEnd(e, () => { setOverlay(null); setBuilderPreload(null) })}
        >
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <h1 className="text-xl font-bold">Meal Builder</h1>
            <button
              onClick={() => { setOverlay(null); setBuilderPreload(null) }}
              className="text-[var(--accent-text)] font-medium text-sm"
            >
              Schließen
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <MealBuilder
              key={JSON.stringify(builderPreload)}
              ingredients={data.ingredients}
              initialEntries={builderInitialEntries}
              initialStyle={builderPreload?.style}
              cycleEnabled={cycleEnabled}
              cyclePhase={cyclePhase}
              dietaryRestrictions={dietaryRestrictions}
              onSave={(entries, mealType, portionCount, style) => {
                handleSaveMeal(entries, mealType, portionCount, style)
                setOverlay(null)
              }}
              onSaveTemplate={handleSaveTemplate}
            />
          </div>
        </div>
      )}

      <main key={tab} className="flex-1 overflow-y-auto min-h-0 overscroll-contain" style={{ paddingBottom: 'calc(4rem + env(safe-area-inset-bottom, 0px))' }}>
        {tab === 'home' && (
          <HomePage
            meals={data.meals}
            templates={data.templates}
            ingredients={data.ingredients}
            dailyKcalGoal={dailyKcalGoal}
            proteinGoalG={proteinGoalG}
            carbsGoalG={carbsGoalG}
            fatGoalG={fatGoalG}
            waterGoalMl={waterGoalMl}
            onRemoveMeal={data.removeMeal}
            onRemoveTemplate={data.removeTemplate}
            onOpenBuilder={handleOpenBuilder}
            onUpdateMeal={data.saveMeal}
            onAddToShopping={handleAddToShopping}
            onOpenFridge={() => setOverlay('fridge')}
            onOpenPlan={() => setOverlay('plan')}
          />
        )}
        {tab === 'trends' && <TrendsPage meals={data.meals} ingredients={data.ingredients} />}
        {tab === 'shop' && (
          <ShoppingPage
            items={data.shoppingList}
            ingredients={data.ingredients}
            onToggle={data.toggleShoppingItem}
            onRemove={data.removeShoppingItem}
            onClear={data.clearShopping}
          />
        )}
        {tab === 'settings' && (
          <SettingsPage
            dailyKcalGoal={dailyKcalGoal}
            onGoalChange={setDailyKcalGoal}
            proteinGoalG={proteinGoalG}
            onProteinGoalChange={setProteinGoalG}
            carbsGoalG={carbsGoalG}
            onCarbsGoalChange={setCarbsGoalG}
            fatGoalG={fatGoalG}
            onFatGoalChange={setFatGoalG}
            waterGoalMl={waterGoalMl}
            onWaterGoalChange={setWaterGoalMl}
            cycleEnabled={cycleEnabled}
            cyclePhase={cyclePhase}
            onCycleToggle={handleCycleToggle}
            onCyclePhaseChange={handleCyclePhaseChange}
            weekStartsOn={weekStartsOn}
            onWeekStartChange={handleWeekStartChange}
            planDays={planDays}
            onPlanDaysChange={handlePlanDaysChange}
            dietaryRestrictions={dietaryRestrictions}
            onDietaryRestrictionsChange={handleDietaryRestrictionsChange}
            ingredients={data.ingredients}
            onSaveIngredient={data.saveIngredient}
            onRemoveIngredient={data.removeIngredient}
            onOpenImport={() => setOverlay('import')}
          />
        )}
      </main>
      <BottomNav active={tab} onChange={setTab} />
    </div>
  )
}
