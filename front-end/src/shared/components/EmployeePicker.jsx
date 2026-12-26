import { useEffect, useState } from 'react'
import { Search, UserRound } from 'lucide-react'
import { fetchEmployees } from '@/roles/hr-manager/api/hrManagerApi'

const RESULT_LIMIT = 8

async function searchAllEmployees(keyword, token, signal) {
  const res = await fetchEmployees({ keyword, size: RESULT_LIMIT }, token, signal)
  return { items: res.content, hasMore: res.totalElements > res.content.length }
}

/**
 * Chọn cán bộ bằng tên, mã cán bộ hoặc CCCD thay cho việc nhập số ID nội bộ.
 * value: { employeeId, employeeCode, birthName, unitId hoặc unitName } hoặc null.
 * search: hàm tìm khai báo ngoài component, trả về { items, hasMore }. Mặc định tìm mọi cán bộ được xem.
 */
export default function EmployeePicker({
  value,
  onChange,
  token,
  units = [],
  search = searchAllEmployees,
  placeholder = 'Gõ tên, mã cán bộ hoặc số CCCD...',
  emptyText = 'Không có cán bộ nào khớp.',
}) {
  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [state, setState] = useState('idle') // idle, loading, done, error

  useEffect(() => {
    const term = keyword.trim()
    if (value || term.length < 2) return undefined

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setState('loading')
      try {
        const found = await search(term, token, controller.signal)
        setResults(found.items)
        setHasMore(found.hasMore)
        setState('done')
      } catch {
        if (!controller.signal.aborted) setState('error')
      }
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [keyword, value, token, search])

  // Tên đơn vị giúp phân biệt những người trùng tên
  const unitNameOf = (employee) =>
    employee.unitName || units.find((unit) => unit.unitId === employee.unitId)?.unitName

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <UserRound className="w-4 h-4 shrink-0 text-slate-500" />
          <div className="min-w-0">
            <div className="font-bold text-slate-900 truncate">{value.birthName}</div>
            <div className="text-[11px] text-slate-500 truncate">
              {[value.employeeCode, unitNameOf(value)].filter(Boolean).join(' • ')}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setKeyword('')
            setResults([])
            setState('idle')
            onChange(null)
          }}
          className="shrink-0 font-semibold text-blue-700 hover:underline"
        >
          Chọn người khác
        </button>
      </div>
    )
  }

  const searching = keyword.trim().length >= 2

  return (
    <div>
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
        <input
          type="text"
          aria-label="Tìm cán bộ"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => {
            // Enter trong ô tìm không được gửi cả biểu mẫu
            if (e.key === 'Enter') e.preventDefault()
          }}
          placeholder={placeholder}
          className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-teal-500"
        />
      </div>

      {searching && state !== 'idle' ? (
        <div className="mt-1 max-h-44 overflow-y-auto rounded-lg border border-slate-200 bg-white">
          {state === 'loading' ? <p className="px-3 py-2 text-slate-500">Đang tìm...</p> : null}
          {state === 'error' ? <p className="px-3 py-2 text-rose-700">Không tìm được cán bộ, vui lòng thử lại.</p> : null}
          {state === 'done' && results.length === 0 ? (
            <p className="px-3 py-2 text-slate-500">{emptyText}</p>
          ) : null}
          {state === 'done'
            ? results.map((employee) => (
                <button
                  key={employee.employeeId}
                  type="button"
                  onClick={() => onChange(employee)}
                  className="block w-full border-b border-slate-100 px-3 py-1.5 text-left last:border-b-0 hover:bg-slate-50"
                >
                  <span className="block font-semibold text-slate-900">{employee.birthName}</span>
                  <span className="block text-[11px] text-slate-500">
                    {[employee.employeeCode, unitNameOf(employee), employee.currentPosition].filter(Boolean).join(' • ')}
                  </span>
                </button>
              ))
            : null}
          {state === 'done' && hasMore ? (
            <p className="px-3 py-1.5 text-[11px] text-slate-500">
              Còn người khác khớp, hãy gõ thêm để thu hẹp.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
