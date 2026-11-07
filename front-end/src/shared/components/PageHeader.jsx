import { FileText, Home, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

const crumbIcons = {
  home: Home,
  profile: FileText,
}

export default function PageHeader({ items = [] }) {
  if (!items || items.length === 0) return null

  return (
    <nav
      aria-label="Breadcrumb"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 pb-1 flex items-center justify-between"
    >
      <ol className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500 overflow-x-auto">
        {items.map((item, idx) => {
          const Icon = crumbIcons[item.icon] ?? FileText
          const isLast = idx === items.length - 1

          return (
            <li key={item.label} className="flex items-center gap-1.5 shrink-0">
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}

              {item.current || isLast ? (
                <span
                  aria-current="page"
                  className="font-bold text-slate-800 flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-200/60"
                >
                  <Icon className="h-3.5 w-3.5 text-slate-600" />
                  <span>{item.label}</span>
                </span>
              ) : item.to ? (
                <Link
                  to={item.to}
                  className="hover:text-blue-700 flex items-center gap-1 transition-colors px-1.5 py-0.5 rounded hover:bg-slate-200/50"
                >
                  <Icon className="h-3.5 w-3.5 text-slate-400" />
                  <span>{item.label}</span>
                </Link>
              ) : (
                <span className="flex items-center gap-1 text-slate-600">
                  <Icon className="h-3.5 w-3.5 text-slate-400" />
                  <span>{item.label}</span>
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
