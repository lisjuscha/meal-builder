import { Trash2 } from 'lucide-react'
import type { ShoppingListItem, Ingredient } from '../types'

interface Props {
  items: ShoppingListItem[]
  ingredients: Ingredient[]
  onToggle: (item: ShoppingListItem) => void
  onRemove: (id: string) => void
  onClear: () => void
}

export function ShoppingPage({ items, ingredients, onToggle, onRemove, onClear }: Props) {
  const ingMap = new Map(ingredients.map(i => [i.id, i]))
  const unchecked = items.filter(i => !i.checked)
  const checked = items.filter(i => i.checked)

  return (
    <div>
      <div
        className="sticky top-0 z-10 bg-[var(--bg)] dark:bg-[var(--bg)] px-4 pb-3"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex items-center justify-between pt-2">
          <h1 className="text-xl font-bold">Einkaufsliste</h1>
          {items.length > 0 && (
            <button onClick={onClear} className="text-sm text-[#CB5A47] font-medium">Leeren</button>
          )}
        </div>
      </div>
      <div className="px-4 pb-6">

      {items.length === 0 ? (
        <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl p-8 text-center text-sm text-[var(--muted)]">
          Noch keine Artikel.<br />Füge Zutaten aus einem Meal hinzu.
        </div>
      ) : (
        <div className="space-y-3">
          {unchecked.length > 0 && (
            <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl overflow-hidden">
              {unchecked.map((item, i) => {
                const ing = ingMap.get(item.ingredientId)
                return (
                  <div key={item.id} className={`flex items-center gap-3 px-4 py-3 ${i < unchecked.length - 1 ? 'border-b border-[var(--border)] dark:border-[var(--border)]' : ''}`}>
                    <button
                      onClick={() => onToggle(item)}
                      className="w-6 h-6 rounded-full border-2 border-[var(--border)] dark:border-[var(--border)] shrink-0"
                    />
                    <div className="flex-1 text-sm">
                      <span className="font-medium">{ing?.name ?? item.ingredientId}</span>
                      <span className="text-[var(--muted)] ml-2">{Math.round(item.amountGrams)} g</span>
                    </div>
                    <button onClick={() => onRemove(item.id)} className="text-[var(--muted)] dark:text-[var(--muted)]">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {checked.length > 0 && (
            <div className="bg-[var(--surface)] dark:bg-[var(--surface)] rounded-xl overflow-hidden opacity-50">
              {checked.map((item, i) => {
                const ing = ingMap.get(item.ingredientId)
                return (
                  <div key={item.id} className={`flex items-center gap-3 px-4 py-3 ${i < checked.length - 1 ? 'border-b border-[var(--border)] dark:border-[var(--border)]' : ''}`}>
                    <button
                      onClick={() => onToggle(item)}
                      className="w-6 h-6 rounded-full border-2 border-[#DD7057] bg-[#DD7057] shrink-0 flex items-center justify-center"
                    >
                      <span className="text-[#272233] text-xs">✓</span>
                    </button>
                    <div className="flex-1 text-sm line-through text-[var(--muted)]">
                      {ing?.name ?? item.ingredientId}
                      <span className="ml-2">{Math.round(item.amountGrams)} g</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  )
}
