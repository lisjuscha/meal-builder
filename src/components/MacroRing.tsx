interface Props {
  proteinG: number
  carbsG: number
  fatG: number
  size?: number
}

export function MacroRing({ proteinG, carbsG, fatG, size = 120 }: Props) {
  const total = proteinG + carbsG + fatG
  if (total === 0) return null

  const r = 40
  const cx = 60
  const cy = 60
  const circumference = 2 * Math.PI * r

  const segments = [
    { value: proteinG, color: '#6C8CA6', label: 'Protein' },
    { value: carbsG,   color: '#F4A971', label: 'Kohlenhydrate' },
    { value: fatG,     color: '#CB5A47', label: 'Fett' },
  ]

  let offset = 0
  const arcs = segments.map(seg => {
    const fraction = seg.value / total
    const dash = fraction * circumference
    const arc = { ...seg, dash, offset, fraction }
    offset += dash
    return arc
  })

  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border)" strokeWidth="18" />
        {arcs.map(arc => (
          <circle
            key={arc.label}
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={arc.color}
            strokeWidth="18"
            strokeDasharray={`${arc.dash} ${circumference - arc.dash}`}
            strokeDashoffset={-arc.offset}
            strokeLinecap="butt"
            style={{ transform: 'rotate(-90deg)', transformOrigin: '60px 60px' }}
          />
        ))}
        <text x={cx} y={cy - 6} textAnchor="middle" fontSize="11" fill="currentColor" className="font-semibold">
          {Math.round(total)}g
        </text>
        <text x={cx} y={cy + 8} textAnchor="middle" fontSize="9" fill="var(--muted)">Makros</text>
      </svg>
      <div className="flex flex-col gap-1 text-xs">
        {segments.map(s => (
          <div key={s.label} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: s.color }} />
            <span className="text-[var(--muted)] dark:text-[var(--muted)]">{s.label}</span>
            <span className="font-medium ml-auto pl-2">{Math.round(s.value)}g</span>
          </div>
        ))}
      </div>
    </div>
  )
}
