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
      className="mx-auto max-w-7xl px-4 sm:px-6 pt-2.5 pb-1 flex items-center justify-between"
    >
      <ol className="flex min-w-0 items-center gap-1.5 text-xs text-gray-500 overflow-x-auto">
        {items.map((item, idx) => {
          const Icon = crumbIcons[item.icon] ?? FileText
          const isLast = idx === items.length - 1

          return (
            <li key={item.label} className="flex items-center gap-1.5 shrink-0">
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />}

              {item.current || isLast ? (
                <span
                  aria-current="page"
                  className="font-semibold text-gray-900 flex items-center gap-1"
                >
                  <Icon className="h-3.5 w-3.5 text-gray-500" />
                  <span>{item.label}</span>
                </span>
              ) : item.to ? (
                <Link
                  to={item.to}
                  className="hover:text-blue-700 flex items-center gap-1 transition-colors"
                >
                  <Icon className="h-3.5 w-3.5 text-gray-400" />
                  <span>{item.label}</span>
                </Link>
              ) : (
                <span className="flex items-center gap-1 text-gray-600">
                  <Icon className="h-3.5 w-3.5 text-gray-400" />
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
