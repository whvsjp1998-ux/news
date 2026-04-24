'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Newspaper, BookOpen, Wand2, Rss } from 'lucide-react'
import { cn } from '@/lib/utils'

const nav = [
  { href: '/dashboard', label: '总览', icon: LayoutDashboard },
  { href: '/articles', label: '文章库', icon: Newspaper },
  { href: '/topics', label: '选题', icon: BookOpen },
  { href: '/generate', label: '创作', icon: Wand2 },
  { href: '/sources', label: 'RSS 源', icon: Rss },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed left-0 top-0 h-full w-56 bg-zinc-900 text-zinc-100 flex flex-col z-10">
      <div className="px-5 py-5 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-blue-500 flex items-center justify-center text-xs font-bold">AI</div>
          <span className="font-semibold text-sm">AI 资讯工作台</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
              pathname === href || pathname.startsWith(href + '/')
                ? 'bg-zinc-700 text-white'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
            )}
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-zinc-800 text-xs text-zinc-500">
        v0.1 · DeepSeek
      </div>
    </aside>
  )
}
