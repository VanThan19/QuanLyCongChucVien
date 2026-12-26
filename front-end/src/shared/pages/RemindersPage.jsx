import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { fetchReminders } from '@/shared/api/reminderApi'
import { useAuth } from '@/shared/auth/useAuth'

const TYPES = [
  { code: '', label: 'Tất cả' },
  { code: 'PAY_RISE', label: 'Nâng lương' },
  { code: 'CONTRACT', label: 'Hợp đồng' },
  { code: 'RETIREMENT', label: 'Nghỉ hưu' },
  { code: 'APPOINTMENT', label: 'Hết nhiệm kỳ' },
]

function formatDate(value) {
  return value ? value.split('-').reverse().join('/') : '—'
}

function dueLabel(days) {
  if (days < 0) return `Quá hạn ${-days} ngày`
  if (days === 0) return 'Đến hạn hôm nay'
  return `Còn ${days} ngày`
}

export default function RemindersPage() {
  const { token } = useAuth()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [params] = useSearchParams()
  const [type, setType] = useState(params.get('type') || '')

  useEffect(() => {
    const controller = new AbortController()
    fetchReminders(token, controller.signal)
      .then((data) => setItems(data || []))
      .catch((err) => {
        if (err?.name !== 'AbortError') setError(err.message)
      })
    return () => controller.abort()
  }, [token])

  const shown = (items || []).filter((item) => !type || item.type === type)
  const count = (code) => (items || []).filter((item) => !code || item.type === code).length

  return (
    <div>
      <EnterpriseHeader title="Nhắc việc đến hạn" />
      <div className="space-y-4 p-4 sm:px-6">
        <p className="text-sm text-slate-500">
          Nâng lương trong 6 tháng tới, hợp đồng hết hạn trong 90 ngày, nghỉ hưu trong 12 tháng tới, hết nhiệm kỳ trong 6 tháng tới, gồm cả việc đã quá hạn.
        </p>

      <div className="flex flex-wrap gap-2">
        {TYPES.map((option) => (
          <button
            key={option.code}
            type="button"
            onClick={() => setType(option.code)}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
              type === option.code
                ? 'border-brand bg-brand text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-brand'
            }`}
          >
            {option.label} ({count(option.code)})
          </button>
        ))}
      </div>

      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>
      ) : items === null ? (
        <p className="text-sm text-slate-500">Đang tải...</p>
      ) : shown.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white px-3 py-6 text-center text-sm text-slate-500">
          Không có việc nào đến hạn.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-3 py-2">Cán bộ</th>
                <th className="px-3 py-2">Đơn vị</th>
                <th className="px-3 py-2">Việc cần làm</th>
                <th className="px-3 py-2">Ngày đến hạn</th>
                <th className="px-3 py-2">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((item, index) => (
                <tr key={`${item.type}-${item.employeeId}-${index}`}>
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-900">{item.fullName}</div>
                    <div className="font-mono text-xs text-slate-500">{item.employeeCode}</div>
                  </td>
                  <td className="px-3 py-2">{item.unitName}</td>
                  <td className="px-3 py-2">{item.title}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{formatDate(item.dueDate)}</td>
                  <td className={`px-3 py-2 whitespace-nowrap font-medium ${
                    item.daysRemaining < 0 ? 'text-rose-700' : item.daysRemaining <= 30 ? 'text-amber-700' : 'text-slate-600'
                  }`}
                  >
                    {dueLabel(item.daysRemaining)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>
    </div>
  )
}
