import { Home, TrendingUp, ShoppingCart, Settings } from 'lucide-react'

type Tab = 'home' | 'trends' | 'shop' | 'settings'

interface Props {
  active: Tab
  onChange: (tab: Tab) => void
}

const TABS: { id: Tab; icon: typeof Home; label: string }[] = [
  { id: 'home',     icon: Home,          label: 'Heute' },
  { id: 'trends',   icon: TrendingUp,    label: 'Trends' },
  { id: 'shop',     icon: ShoppingCart,  label: 'Einkauf' },
  { id: 'settings', icon: Settings,      label: 'Einstellungen' },
]

export function BottomNav({ active, onChange }: Props) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 pointer-events-none"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)' }}
    >
      {/* Liquid-glass floating bar: neutral frosted material, adapts to the
          background via blur — no colour tint, no saturation boost. */}
      <div className="pointer-events-auto mx-3 flex rounded-[22px] border border-black/[0.06] dark:border-white/[0.12] bg-white/70 dark:bg-white/[0.12] shadow-lg shadow-black/5 backdrop-blur-xl">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.id === active
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-[10px] font-medium transition-colors ${
                isActive
                  ? 'text-[var(--text)]'
                  : 'text-[var(--muted)]'
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 1.8} />
              {tab.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
