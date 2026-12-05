/** Peak mark: two mountain peaks forming an upward arrow, a paw-pad dot on the summit. */
export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#6d3df5" />
      <path d="M8 36 L 20 16 L 26 25 L 31 18 L 40 36 Z" fill="#c6f432" />
      <path d="M20 16 L 24 22.5 L 21 23.5 L 17.5 20.5 Z" fill="#ffffff" />
      <circle cx="31" cy="11" r="3" fill="#ffffff" />
      <circle cx="26.5" cy="9" r="1.6" fill="#ffffff" />
      <circle cx="35.5" cy="9" r="1.6" fill="#ffffff" />
    </svg>
  )
}

export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className={`font-display text-xl font-bold ${light ? 'text-white' : 'text-navy-900'}`}>SHYŃ</span>
    </span>
  )
}
