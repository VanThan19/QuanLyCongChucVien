import { TABLE_CLASSES } from '@/shared/components/DataTable'

export default function StaffRecordSection({ index, title, id, children }) {
  const order = String(index).padStart(2, '0')

  return (
    <section id={id} className="scroll-mt-24 break-inside-avoid border-t border-gray-300 pt-4 first:border-t-0 first:pt-0 print:break-inside-auto">
      <h2 className="text-sm font-bold uppercase tracking-wide text-gray-900">
        {order}. {title}
      </h2>
      <div className="mt-2.5">{children}</div>
    </section>
  )
}

export function FactList({ items }) {
  return (
    <dl className="grid grid-cols-1 border-t border-gray-200 sm:grid-cols-2">
      {items.map((item) => (
        <div
          key={item.label}
          className={`flex flex-wrap items-baseline gap-x-1.5 border-b border-gray-200 py-1.5 pr-4 text-[13px] ${
            item.wide ? 'sm:col-span-2' : ''
          }`}
        >
          <dt className="text-gray-700">{item.label}:</dt>
          <dd className="font-medium whitespace-pre-wrap text-gray-900">{item.value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

export function RecordTable({ columns, rows, emptyLabel }) {
  if (rows.length === 0) {
    return <p className="text-[13px] text-gray-500">{emptyLabel}</p>
  }

  return (
    <div className="overflow-x-auto border border-gray-200">
      <table className={`${TABLE_CLASSES.table} min-w-[680px]`}>
        <thead>
          <tr className={TABLE_CLASSES.theadRow}>
            {columns.map((column, idx) => {
              const isLast = idx === columns.length - 1
              return (
                <th key={column.key} className={`${isLast ? TABLE_CLASSES.thLast : TABLE_CLASSES.th} ${column.className ?? ''}`}>
                  {column.label}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className={TABLE_CLASSES.tbody}>
          {rows.map((row) => (
            <tr key={row.key} className={`${TABLE_CLASSES.tr} break-inside-avoid`}>
              {columns.map((column, idx) => {
                const isLast = idx === columns.length - 1
                return (
                  <td key={column.key} className={`${isLast ? TABLE_CLASSES.tdLast : TABLE_CLASSES.td} text-gray-700 ${column.cellClassName ?? ''}`}>
                    {row.cells[column.key] || '—'}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
