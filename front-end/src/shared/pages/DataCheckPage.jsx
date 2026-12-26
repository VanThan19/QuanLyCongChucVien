import { useEffect, useState } from 'react'
import { useAuth } from '@/shared/auth/useAuth'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { fetchDataCheck } from '@/shared/api/roadmapApi'

const PAGE_SIZE = 20

export default function DataCheckPage() {
  const { token } = useAuth()
  const [profiles, setProfiles] = useState(null)
  const [error, setError] = useState('')
  const [onlyErrors, setOnlyErrors] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchDataCheck(token, controller.signal)
      .then(setProfiles)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message)
      })
    return () => controller.abort()
  }, [token])

  if (error) {
    return <p className="m-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
  }
  if (!profiles) return <p className="p-4 text-sm text-gray-500">Đang soát hồ sơ...</p>

  const keyword = search.trim().toLowerCase()
  const shown = profiles.filter(
    (item) =>
      (!onlyErrors || item.issues.some((issue) => issue.error)) &&
      (!keyword || `${item.employeeCode} ${item.fullName} ${item.unitName}`.toLowerCase().includes(keyword)),
  )
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const errorCount = profiles.filter((item) => item.issues.some((issue) => issue.error)).length

  return (
    <div>
      <EnterpriseHeader title="Soát mâu thuẫn hồ sơ" />
      <div className="mx-auto max-w-4xl space-y-3 p-4">
      <div>
        <p className="mt-1 text-xs text-gray-600">
          {profiles.length} hồ sơ có điểm cần xem, trong đó {errorCount} hồ sơ có dữ liệu chắc chắn sai. Hệ thống chỉ
          nhắc, không tự sửa hồ sơ.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(0)
          }}
          placeholder="Tìm mã, họ tên, đơn vị..."
          className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
        />
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={onlyErrors}
            onChange={(event) => {
              setOnlyErrors(event.target.checked)
              setPage(0)
            }}
          />
          Chỉ xem lỗi chắc chắn
        </label>
      </div>

      {shown.length === 0 && <p className="text-sm text-gray-600">Không có hồ sơ nào cần xem.</p>}
      {shown.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((item) => (
        <div key={item.employeeId} className="rounded-md border border-gray-300 bg-white p-3">
          <p className="text-sm font-semibold text-gray-900">
            {item.employeeCode} · {item.fullName}
            <span className="ml-2 text-xs font-normal text-gray-500">{item.unitName}</span>
          </p>
          <ul className="mt-1 space-y-1 text-xs">
            {item.issues.map((issue) => (
              <li key={issue.message} className={issue.error ? 'text-red-700' : 'text-amber-700'}>
                {issue.error ? 'Sai: ' : 'Cần xem: '}
                {issue.message}
              </li>
            ))}
          </ul>
        </div>
      ))}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-md border border-gray-300 bg-white px-3 py-1 disabled:opacity-50">
            Trước
          </button>
          <span className="tabular-nums">{page + 1} / {pages}</span>
          <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="rounded-md border border-gray-300 bg-white px-3 py-1 disabled:opacity-50">
            Sau
          </button>
        </div>
      )}
      </div>
    </div>
  )
}
