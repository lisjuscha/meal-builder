import { useState, useMemo, useRef, useEffect } from 'react'
import { Check } from 'lucide-react'
import type { Ingredient, IngredientCategory, CookingStyle } from '../types'
import { getHealthTags, isInSeason, isCycleRecommended } from '../utils'

const CATEGORIES: IngredientCategory[] = ['Protein', 'Kohlenhydrate', 'Gemüse', 'Obst', 'Milchprodukt', 'Fett', 'Gewürz']
const STYLES: CookingStyle[] = ['Klassisch', 'Asiatisch', 'Mediterran']

const STORAGE_KEY = 'fridgeSelection'

interface Props {
  ingredients: Ingredient[]
  cycleEnabled?: boolean
  cyclePhase?: string
  dietaryRestrictions?: string[]
  onConfirm: (entries: { ingredientId: string; amountGrams: number }[], style: CookingStyle) => void
  onClose: () => void
}

export function FridgePicker({ ingredients, cycleEnabled, cyclePhase, dietaryRestrictions, onConfirm, onClose }: Props) {
  const [selected, setSelected] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? new Set(JSON.parse(saved) as string[]) : new Set()
    } catch { return new Set() }
  })
  const [style, setStyle] = useState<CookingStyle>('Klassisch')
  const [search, setSearch] = useState('')
  const startX = useRef(0)
  const startY = useRef(0)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...selected]))
  }, [selected])

  function toggle(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function clearAll() {
    setSelected(new Set())
  }

  const selectedIngredients = useMemo(
    () => ingredients.filter(i => selected.has(i.id)),
    [ingredients, selected]
  )

  function confirm() {
    const pick = (cat: IngredientCategory, max: number) =>
      selectedIngredients.filter(i => i.category === cat).slice(0, max)

    const combo = [
      ...pick('Protein', 1),
      ...pick('Kohlenhydrate', 1),
      ...pick('Gemüse', 3),
      ...pick('Obst', 1),
      ...pick('Milchprodukt', 1),
      ...pick('Fett', 1),
      ...pick('Gewürz', 2),
    ]

    onConfirm(combo.map(i => ({ ingredientId: i.id, amountGrams: i.defaultAmountGrams })), style)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Was hab ich daheim?"
      className="fixed inset-0 bg-[var(--surface)] dark:bg-[var(--bg)] z-50 flex flex-col"
      style={{ paddingTop: 'calc(var(--safe-top) + 8px)' }}
      onTouchStart={e => { startX.current = e.touches[0].clientX < 50 ? e.touches[0].clientX : -1; startY.current = e.touches[0].clientY }}
      onTouchEnd={e => { if (startX.current < 0) return; const dx = e.changedTouches[0].clientX - startX.current; if (dx > 80 && dx > Math.abs(e.changedTouches[0].clientY - startY.current)) onClose() }}
    >
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={onClose} className="text-[var(--muted)] font-medium text-sm">← Zurück</button>
          <div className="flex items-center gap-3">
            {selected.size > 0 && (
              <button onClick={clearAll} className="text-xs text-[var(--muted)] underline">Alles löschen</button>
            )}
            <span className="text-sm text-[var(--muted)]">{selected.size} ausgewählt</span>
          </div>
        </div>
        <h2 className="text-xl font-bold mb-1">Was hab ich daheim?</h2>
        <p className="text-sm text-[var(--muted)] mb-4">Tippe an was du hast — wird für nächstes Mal gespeichert.</p>

        {/* Style picker */}
        <div className="flex gap-2 mb-4">
          {STYLES.map(s => (
            <button
              key={s}
              onClick={() => setStyle(s)}
              className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${
                style === s
                  ? 'bg-[#DD7057] text-[#272233]'
                  : 'bg-[var(--surface2)] dark:bg-[var(--surface)] text-[var(--muted)] dark:text-[var(--text)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-4">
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

        {cycleEnabled && cyclePhase && (
          <div className="flex items-center gap-2 mb-3 px-1">
            <span className="w-2 h-2 rounded-full bg-pink-400 inline-block shrink-0" />
            <span className="text-xs text-[var(--muted)]">Empfohlen für <strong className="text-pink-500">{cyclePhase}</strong>-Phase</span>
          </div>
        )}

        <div className="space-y-2">
          {CATEGORIES.map(cat => {
            const catIngredients = ingredients
              .filter(i => i.category === cat)
              .filter(i => !search.trim() || i.name.toLowerCase().includes(search.toLowerCase()))
              .sort((a, b) => (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0))
            if (catIngredients.length === 0) return null
            const selectedCount = catIngredients.filter(i => selected.has(i.id)).length
            return (
              <div key={cat} className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[var(--border)] dark:border-[var(--border)] flex items-center justify-between">
                  <span className="font-semibold text-sm">{cat}</span>
                  {selectedCount > 0 && (
                    <span className="text-xs bg-[#DD7057]/15 dark:bg-[#DD7057]/20 text-[var(--accent-text)] dark:text-[var(--accent-text)] px-2 py-0.5 rounded-full">{selectedCount}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 p-3">
                  {catIngredients.map(ing => {
                    const isSelected = selected.has(ing.id)
                    const tags = getHealthTags(ing)
                    const seasonal = isInSeason(ing.name)
                    const isCycleRec = cycleEnabled && cyclePhase ? isCycleRecommended(ing.name, cyclePhase) : false
                    const hasAllergen = !!(dietaryRestrictions?.length && ing.allergens?.some(a => dietaryRestrictions.includes(a)))
                    return (
                      <button
                        key={ing.id}
                        onClick={() => toggle(ing.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                          isSelected
                            ? 'bg-[#DD7057] border-[#DD7057] text-[#272233]'
                            : hasAllergen
                              ? 'bg-[#CB5A47]/15 dark:bg-[#CB5A47]/20 border-[#CB5A47] dark:border-[#CB5A47] text-[var(--text)] dark:text-[var(--text)]'
                              : 'bg-[var(--surface2)] dark:bg-[var(--surface2)] border-[var(--border)] dark:border-[var(--border)] text-[var(--text)] dark:text-[var(--text)]'
                        }`}
                      >
                        {isSelected && <Check size={12} />}
                        {ing.isFavorite && !isSelected && <span className="text-[var(--accent-text)] text-xs">★</span>}
                        {ing.name}
                        {seasonal && ' 🍃'}
                        {!isSelected && hasAllergen && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#CB5A47] inline-block" />
                        )}
                        {!isSelected && !hasAllergen && isCycleRec && (
                          <span className="w-1.5 h-1.5 rounded-full bg-pink-400 inline-block" />
                        )}
                        {!isSelected && !hasAllergen && !isCycleRec && tags.length > 0 && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#A87C9B] inline-block" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {selected.size > 0 && (
        <div className="p-4 bg-[var(--surface)] dark:bg-[var(--bg)]" style={{ paddingBottom: 'max(var(--safe-bottom), 20px)' }}>
          <button
            onClick={confirm}
            className="w-full bg-[#DD7057] text-[#272233] rounded-xl py-3.5 font-bold text-base"
          >
            {style} · Meal Builder öffnen →
          </button>
        </div>
      )}
    </div>
  )
}
