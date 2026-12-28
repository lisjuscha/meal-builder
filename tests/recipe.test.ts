import { describe, it, expect } from 'vitest'
import { generateRecipe, getNutritionRating } from '../src/utils/recipeGenerator'
import type { Ingredient, SelectedEntry } from '../src/types'

function ing(partial: Partial<Ingredient>): Ingredient {
  return {
    id: 'x', name: 'Zutat', category: 'Gemüse',
    caloriesPer100g: 0, proteinPer100g: 0, fatPer100g: 0, carbsPer100g: 0,
    saturatedFatPer100g: 0, fiberPer100g: 0, defaultAmountGrams: 100, isFavorite: false,
    ...partial,
  }
}

const huhn = ing({ id: 'p', name: 'Hähnchen', category: 'Protein', caloriesPer100g: 100, proteinPer100g: 20, fatPer100g: 5, saturatedFatPer100g: 1 })
const brokkoli = ing({ id: 'v', name: 'Brokkoli', category: 'Gemüse', caloriesPer100g: 30, proteinPer100g: 2, carbsPer100g: 6, fiberPer100g: 4 })

const entries: SelectedEntry[] = [
  { ingredient: huhn, amountGrams: 150 },
  { ingredient: brokkoli, amountGrams: 200 },
]

describe('generateRecipe — nutrition totals (per-100g scaling)', () => {
  const r = generateRecipe(entries, 1, 'Klassisch', 'Mittagessen')
  // Hand-computed: Σ per100g * grams / 100
  it('calories = 100*1.5 + 30*2 = 210', () => expect(r.totalCalories).toBeCloseTo(210, 5))
  it('protein = 20*1.5 + 2*2 = 34', () => expect(r.totalProtein).toBeCloseTo(34, 5))
  it('fat = 5*1.5 = 7.5', () => expect(r.totalFat).toBeCloseTo(7.5, 5))
  it('carbs = 6*2 = 12', () => expect(r.totalCarbs).toBeCloseTo(12, 5))
  it('saturated fat = 1*1.5 = 1.5', () => expect(r.totalSaturatedFat).toBeCloseTo(1.5, 5))
  it('fiber = 4*2 = 8', () => expect(r.totalFiber).toBeCloseTo(8, 5))
})

describe('generateRecipe — portion scaling', () => {
  it('ingredient amounts scale with portionCount', () => {
    const r = generateRecipe(entries, 2, 'Klassisch', 'Mittagessen')
    expect(r.ingredientList).toContain('300 g Hähnchen')
    expect(r.ingredientList).toContain('400 g Brokkoli')
  })
  it('stores nutrition PER PORTION (day totals scale by portionCount in the pages)', () => {
    // Decision B: the stored recipe values are per portion (so existing meals
    // stay valid — no migration); Home/Trends/MealPlan multiply by the meal's
    // portionCount for day totals, and the detail view labels them "pro Portion".
    const one = generateRecipe(entries, 1, 'Klassisch', 'Mittagessen')
    const three = generateRecipe(entries, 3, 'Klassisch', 'Mittagessen')
    expect(three.totalCalories).toBeCloseTo(one.totalCalories, 5)
  })
})

describe('getNutritionRating (traffic light)', () => {
  it('green when protein, saturated fat and fiber are all good', () => {
    const r = generateRecipe(entries, 1, 'Klassisch', 'Mittagessen')
    expect(getNutritionRating(r, 'Mittagessen')).toBe('green')
  })
  it('red when all three criteria fail', () => {
    const bad = generateRecipe([{ ingredient: ing({ name: 'Butter', category: 'Fett', caloriesPer100g: 500, proteinPer100g: 5, fatPer100g: 40, saturatedFatPer100g: 20 }), amountGrams: 100 }], 1, 'Klassisch', 'Mittagessen')
    expect(getNutritionRating(bad, 'Mittagessen')).toBe('red')
  })
  it('yellow when only one criterion is met', () => {
    const mid = generateRecipe([{ ingredient: ing({ name: 'Mager', category: 'Protein', proteinPer100g: 30, saturatedFatPer100g: 20 }), amountGrams: 100 }], 1, 'Klassisch', 'Mittagessen')
    expect(getNutritionRating(mid, 'Mittagessen')).toBe('yellow')
  })
})
