import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/shared/auth/useAuth'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { useToast } from '@/shared/toast/ToastContext'
import { fetchAppointments, recordAppointment } from '@/shared/api/appointmentApi'

const PAGE_SIZE = 20
const FILTERS = [
  ['DUE_SOON', 'Sắp hết nhiệm kỳ'],
  ['EXPIRED', 'Quá hạn hoặc chưa nhập quyết định'],
  ['', 'Tất cả'],
]

const formatDate = (value) => (value ? value.split('-').reverse().join('/') : '—')
const addYears = (value, years) =>
  value ? `${Number(value.slice(0, 4)) + years}${value.slice(4)}`.replace(/-02-29$/, '-02-28') : ''

function DecisionForm({ person, token, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({
    kind: person.suggestExtend ? 'EXTEND' : person.appointmentDate ? 'REAPPOINT' : 'APPOINT',
    position: person.position,
    decisionNumber: '',
    decisionDate: '',
    fromDate: '',
    toDate: '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const update = (key, value) =>
    setForm((current) => {
      const next = { ...current, [key]: value }
      // Điền sẵn ngày hết nhiệm kỳ, người nhập vẫn sửa được
      if (key === 'fromDate' || key === 'kind') {
        next.toDate = next.kind === 'EXTEND' ? person.retirementDate || '' : addYears(next.fromDate, 5)
      }
      return next
    })

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await recordAppointment(person.employeeId, { ...form, decisionDate: form.decisionDate || null }, token)
      toast.success('Đã ghi quyết định.')
      onSaved()
    } catch (err) {
      setError(err.message || 'Không lưu được quyết định.')
      setSaving(false)
    }
  }

  const field = 'w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm'
  return (
    <form onSubmit={submit} className="mt-3 grid gap-3 border-t border-gray-200 pt-3 text-xs sm:grid-cols-2">
      <label className="space-y-1">
        <span>Loại quyết định</span>
        <select value={form.kind} onChange={(e) => update('kind', e.target.value)} className={field}>
          <option value="APPOINT">Bổ nhiệm</option>
          <option value="REAPPOINT">Bổ nhiệm lại</option>
          <option value="EXTEND">Kéo dài đến tuổi nghỉ hưu</option>
        </select>
      </label>
      <label className="space-y-1">
        <span>Chức vụ</span>
        <input required value={form.position} onChange={(e) => update('position', e.target.value)} className={field} />
      </label>
      <label className="space-y-1">
        <span>Số quyết định</span>
        <input required value={form.decisionNumber} onChange={(e) => update('decisionNumber', e.target.value)} className={field} />
      </label>
      <label className="space-y-1">
        <span>Ngày ký</span>
        <input type="date" value={form.decisionDate} onChange={(e) => update('decisionDate', e.target.value)} className={field} />
      </label>
      <label className="space-y-1">
        <span>Bắt đầu từ ngày</span>
        <input required type="date" value={form.fromDate} onChange={(e) => update('fromDate', e.target.value)} className={field} />
      </label>
      <label className="space-y-1">
        <span>Hết nhiệm kỳ ngày</span>
        <input required type="date" value={form.toDate} onChange={(e) => update('toDate', e.target.value)} className={field} />
      </label>
      {error && <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-red-700 sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={saving} className="rounded-md bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50">
          {saving ? 'Đang lưu...' : 'Lưu quyết định'}
        </button>
        <button type="button" onClick={onClose} className="rounded-md border border-gray-300 bg-white px-4 py-2">
          Hủy
        </button>
      </div>
    </form>
  )
}

export default function AppointmentPage() {
  const { token } = useAuth()
  const [people, setPeople] = useState(null)
  const [error, setError] = useState('')
  const [chosenFilter, setFilter] = useState(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState(null)

  const load = useCallback(
    (signal) =>
      fetchAppointments(token, signal)
        .then(setPeople)
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message)
        }),
    [token],
  )

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  if (error) {
    return <p className="m-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
  }
  if (!people) return <p className="p-4 text-sm text-gray-500">Đang tải...</p>

  // Chưa bấm gì thì mở tab đang có việc
  const filter = chosenFilter ?? (people.some((p) => p.status === 'DUE_SOON') ? 'DUE_SOON' : 'EXPIRED')
  const keyword = search.trim().toLowerCase()
  const shown = people.filter(
    (p) =>
      (!filter || p.status === filter) &&
      (!keyword || `${p.employeeCode} ${p.fullName} ${p.unitName} ${p.position}`.toLowerCase().includes(keyword)),
  )
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))

  return (
    <div>
      <EnterpriseHeader title="Bổ nhiệm, bổ nhiệm lại" />
      <div className="mx-auto max-w-4xl space-y-3 p-4">
      <div>
        <p className="mt-1 text-xs text-gray-600">
          Nhiệm kỳ tối đa 5 năm, nhắc trước 6 tháng. Người chưa nhập quyết định mới được tính từ ngày bổ nhiệm trong hồ sơ.
          Quy tắc theo Nghị định 259/2026/NĐ-CP (viên chức), công chức cần đối chiếu quy định riêng.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(([code, label]) => (
          <button
            key={code}
            type="button"
            onClick={() => {
              setFilter(code)
              setPage(0)
            }}
            className={`rounded-md border px-3 py-1.5 text-sm ${filter === code ? 'border-blue-700 bg-blue-700 text-white' : 'border-gray-300 bg-white text-gray-700'}`}
          >
            {label} ({people.filter((p) => !code || p.status === code).length})
          </button>
        ))}
      </div>
      <input
        value={search}
        onChange={(event) => {
          setSearch(event.target.value)
          setPage(0)
        }}
        placeholder="Tìm mã, họ tên, đơn vị, chức vụ..."
        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
      />

      {shown.length === 0 && <p className="text-sm text-gray-600">Không có ai trong danh sách này.</p>}
      {shown.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((p) => (
        <div key={p.employeeId} className="rounded-md border border-gray-300 bg-white p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {p.employeeCode} · {p.fullName}
              </p>
              <p className="text-xs text-gray-600">{p.position} · {p.unitName}</p>
              <p className="mt-1 text-xs text-gray-700">
                Bổ nhiệm {formatDate(p.appointmentDate)}, hết nhiệm kỳ{' '}
                <strong className={p.status === 'EXPIRED' ? 'text-red-700' : p.status === 'DUE_SOON' ? 'text-amber-700' : ''}>
                  {formatDate(p.termEnd)}
                </strong>
              </p>
              {p.suggestExtend && (
                <p className="text-xs text-amber-700">
                  Nghỉ hưu {formatDate(p.retirementDate)}: còn dưới 24 tháng, xem xét kéo dài thay vì bổ nhiệm lại.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setEditing(editing === p.employeeId ? null : p.employeeId)}
              className="rounded-md border border-blue-700 px-3 py-1.5 text-xs font-semibold text-blue-700"
            >
              Ghi quyết định
            </button>
          </div>
          {editing === p.employeeId && (
            <DecisionForm
              person={p}
              token={token}
              onClose={() => setEditing(null)}
              onSaved={() => {
                setEditing(null)
                load()
              }}
            />
          )}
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
