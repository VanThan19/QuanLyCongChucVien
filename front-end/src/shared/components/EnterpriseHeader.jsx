export default function EnterpriseHeader({ title, subtitle, actions }) {
  return (
    <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3">
      <div className="mx-auto max-w-7xl flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="text-base font-semibold text-gray-900 truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-gray-500 mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  )
}
