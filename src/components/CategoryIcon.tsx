import { Briefcase, Gavel, GraduationCap, Home, Scale, ShieldCheck, ShoppingBag } from 'lucide-react'
import type { Category } from '../data/categories'

const map = {
  scale: Scale,
  shield: ShieldCheck,
  graduation: GraduationCap,
  cart: ShoppingBag,
  briefcase: Briefcase,
  gavel: Gavel,
  home: Home,
}

export default function CategoryIcon({ cat, size = 'md' }: { cat: Category; size?: 'sm' | 'md' | 'lg' }) {
  const Icon = map[cat.icon]
  const box = size === 'lg' ? 'h-16 w-16 rounded-2xl' : size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-12 w-12 rounded-2xl'
  const ic = size === 'lg' ? 30 : size === 'sm' ? 18 : 24
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${box}`} style={{ background: cat.soft, color: cat.color }}>
      <Icon size={ic} strokeWidth={2.2} />
    </span>
  )
}
