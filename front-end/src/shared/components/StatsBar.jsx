/** unknown: chưa tải được dữ liệu, hiện "—" thay cho số 0. */
export default function StatsBar({ items = [], rightSlot = null, unknown = false }) {
  if ((!items || items.length === 0) && !rightSlot) return null

  return (
    <div className="border border-gray-200 bg-white px-3.5 py-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 text-xs">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        {items.map((item, idx) => (
          <div
            key={item.label || idx}
            className={`flex items-baseline gap-1.5 ${
              idx < items.length - 1 ? 'sm:border-r sm:border-gray-200 sm:pr-5' : ''
            }`}
          >
            <span className="text-gray-500">{item.label}:</span>
            <span
              className={`tabular-nums ${
                item.boldValue ? 'font-bold text-[13px]' : 'font-semibold'
              } ${(!unknown && item.valueClass) || 'text-gray-900'}`}
            >
              {unknown ? '—' : item.value}
            </span>
            {item.suffix && (
              <span className="text-gray-400 tabular-nums">{item.suffix}</span>
            )}
          </div>
        ))}
      </div>

      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  )
}
