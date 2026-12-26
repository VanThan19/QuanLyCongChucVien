export default function ProfileFormSection({ index, title, aside, children }) {
  const order = String(index + 1).padStart(2, '0')
  const fields = (
    <div className={`grid grid-cols-1 gap-x-5 gap-y-3 md:grid-cols-6 ${aside ? 'min-w-0 flex-1' : ''}`}>
      {children}
    </div>
  )

  return (
    <section className="overflow-hidden border border-gray-200 bg-white">
      <header className="flex items-center gap-2.5 border-b border-gray-200 bg-gray-100 px-4 py-2">
        <span className="text-xs font-mono font-semibold text-blue-700">{order}</span>
        <h2 className="text-[13px] font-semibold text-gray-900">{title}</h2>
      </header>
      {aside ? (
        <div className="flex flex-col gap-5 px-4 py-3.5 lg:flex-row lg:items-start">
          {fields}
          {aside}
        </div>
      ) : (
        <div className="px-4 py-3.5">{fields}</div>
      )}
    </section>
  )
}
