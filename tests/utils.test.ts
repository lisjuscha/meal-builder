import { describe, it, expect } from 'vitest'
import {
  categoryDefaultAmount,
  formatGrams,
  formatKcal,
  getHealthTags,
  isCycleRecommended,
  isoDate,
  localDayOf,
} from '../src/utils'
import type { Ingredient } from '../src/types'

function ing(partial: Partial<Ingredient>): Ingredient {
  return {
    id: 'x', name: 'Zutat', category: 'Gemüse',
    caloriesPer100g: 0, proteinPer100g: 0, fatPer100g: 0, carbsPer100g: 0,
    saturatedFatPer100g: 0, fiberPer100g: 0, defaultAmountGrams: 100, isFavorite: false,
    ...partial,
  }
}

describe('categoryDefaultAmount', () => {
  it('returns the configured default per category', () => {
    expect(categoryDefaultAmount('Protein')).toBe(150)
    expect(categoryDefaultAmount('Fett')).toBe(15)
    expect(categoryDefaultAmount('Gewürz')).toBe(10)
  })
})

describe('formatGrams / formatKcal (rounding)', () => {
  it('rounds to whole units for display', () => {
    expect(formatGrams(149.4)).toBe('149 g')
    expect(formatGrams(149.6)).toBe('150 g')
    expect(formatKcal(210.4)).toBe('210 kcal')
    expect(formatKcal(0)).toBe('0 kcal')
  })
})

describe('getHealthTags', () => {
  it('tags omega-3 sources', () => {
    expect(getHealthTags(ing({ name: 'Lachsfilet' })).map(t => t.label)).toContain('Omega-3')
  })
  it('returns no tags for a neutral ingredient', () => {
    expect(getHealthTags(ing({ name: 'Wasser' }))).toEqual([])
  })
})

describe('isCycleRecommended', () => {
  it('matches phase keywords case-insensitively', () => {
    expect(isCycleRecommended('Frischer Spinat', 'Menstruation')).toBe(true)
    expect(isCycleRecommended('Schokolade', 'Luteal')).toBe(true)
  })
  it('returns false for a non-matching ingredient or unknown phase', () => {
    expect(isCycleRecommended('Schokolade', 'Menstruation')).toBe(false)
    expect(isCycleRecommended('Spinat', 'Unbekannt')).toBe(false)
  })
})

describe('isoDate / localDayOf (local, time-zone bound)', () => {
  it('formats the LOCAL calendar date of a Date', () => {
    // Local-constructed date → same Y-M-D in any time zone (no UTC shift).
    expect(isoDate(new Date(2026, 0, 15))).toBe('2026-01-15')
    expect(isoDate(new Date(2026, 11, 31))).toBe('2026-12-31')
  })
  it('localDayOf returns the local day of an ISO timestamp', () => {
    // A local-midday instant stays on the same local day everywhere.
    expect(localDayOf(new Date(2026, 5, 20, 12, 0, 0).toISOString())).toBe('2026-06-20')
  })
})
