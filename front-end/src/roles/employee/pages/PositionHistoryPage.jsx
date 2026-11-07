import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import PageHeader from '@/shared/components/PageHeader'
import { useToast } from '@/shared/toast/ToastContext'
import { useProfileStatus } from '../hooks/useProfileStatus'
import ProfileLockBanner from '../components/ProfileLockBanner'
import { useAuth } from '@/shared/auth/useAuth'
import { resolveEmployeeId } from '../api/personalProfileApi'
import {
  createPositionHistory,
  deletePositionHistory,
  getPositionHistories,
  updatePositionHistory,
} from '../api/positionHistoryApi'
import PositionHistoryForm from '../components/PositionHistoryForm'
import PositionHistoryTable from '../components/PositionHistoryTable'
import { sortPositionRecords } from '../data/positionHistory'

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile' },
  { label: 'Lịch sử chức vụ', icon: 'profile', current: true },
]

const emptyDraft = {
  id: '',
  position: '',
  organization: '',
  fromDate: '',
  toDate: '',
  decisionNumber: '',
  decisionDate: '',
  notes: '',
}

function validate(draft) {
  const errors = {}
  if (!draft.position?.trim()) errors.position = 'Nhập chức danh, chức vụ.'
  if (!draft.organization?.trim()) errors.organization = 'Nhập đơn vị công tác.'
  if (!draft.fromDate) errors.fromDate = 'Chọn từ ngày.'
  if (draft.toDate && draft.fromDate && draft.toDate < draft.fromDate) {
    errors.toDate = 'Đến ngày không được trước từ ngày.'
  }
  if (!draft.decisionNumber?.trim()) errors.decisionNumber = 'Nhập số quyết định.'
  if (!draft.decisionDate) errors.decisionDate = 'Chọn ngày quyết định.'
  else if (draft.fromDate && draft.decisionDate > draft.fromDate) {
    errors.decisionDate = 'Ngày quyết định không được sau từ ngày.'
  }
  return errors
}

export default function PositionHistoryPage() {
  const { user, token } = useAuth()
  const toast = useToast()
  const { isPending, isApproved, isLocked } = useProfileStatus()
  const [employeeId, setEmployeeId] = useState(null)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [draft, setDraft] = useState(null)
  const [errors, setErrors] = useState({})
  const [pendingDeleteId, setPendingDeleteId] = useState('')
  const [notice, setNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    async function loadData() {
      if (!token) {
        setLoading(false)
        setErrorMessage('Chưa đăng nhập hoặc phiên làm việc đã hết hạn.')
        return
      }
      setLoading(true)
      setErrorMessage('')
      try {
        let empId = Number(user?.employeeId)
        if (!Number.isInteger(empId) || empId <= 0) {
          empId = await resolveEmployeeId(user, token, controller.signal)
        }

        if (!active) return

        if (!empId) {
          setErrorMessage('Không tìm thấy mã hồ sơ cán bộ tương ứng với tài khoản đang đăng nhập.')
          setLoading(false)
          return
        }

        setEmployeeId(empId)
        const data = await getPositionHistories(empId, token, controller.signal)
        if (active) {
          setRecords(data)
        }
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setErrorMessage(err?.message || 'Không thể tải danh sách lịch sử chức vụ.')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => {
      active = false
      controller.abort()
    }
  }, [user, token])

  const rows = sortPositionRecords(records)

  function openCreate() {
    setErrors({})
    setNotice('')
    setErrorMessage('')
    setPendingDeleteId('')
    setDraft({ ...emptyDraft })
  }

  function openEdit(record) {
    setErrors({})
    setNotice('')
    setErrorMessage('')
    setPendingDeleteId('')
    setDraft({
      ...emptyDraft,
      ...record,
      notes: record.notes || '',
    })
  }

  function closeForm() {
    if (submitting) return
    setDraft(null)
    setErrors({})
  }

  async function saveRecord(event) {
    event.preventDefault()
    const cleaned = {
      ...draft,
      position: draft.position ? draft.position.trim() : '',
      organization: draft.organization ? draft.organization.trim() : '',
      decisionNumber: draft.decisionNumber ? draft.decisionNumber.trim() : '',
      notes: draft.notes ? draft.notes.trim() : '',
    }
    const nextErrors = validate(cleaned)
    if (Object.keys(nextErrors).length > 0) {
      setDraft(cleaned)
      setErrors(nextErrors)
      return
    }

    setSubmitting(true)
    setNotice('')
    setErrorMessage('')

    try {
      if (cleaned.id) {
        const updated = await updatePositionHistory(cleaned.id, cleaned, token)
        setRecords((current) => current.map((r) => (r.id === updated.id ? updated : r)))
        toast.success('Đã cập nhật lịch sử chức vụ thành công. thành công!')
        setNotice('Đã cập nhật lịch sử chức vụ thành công..')
      } else {
        if (!employeeId) {
          throw new Error('Chưa xác định được mã cán bộ để thêm lịch sử chức vụ.')
        }
        const created = await createPositionHistory(employeeId, cleaned, token)
        setRecords((current) => [...current, created])
        toast.success('Đã thêm lịch sử chức vụ thành công. thành công!')
        setNotice('Đã thêm lịch sử chức vụ thành công..')
      }
      setDraft(null)
      setErrors({})
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi lưu lịch sử chức vụ.')
    } finally {
      setSubmitting(false)
    }
  }

  async function confirmDelete(id) {
    setNotice('')
    setErrorMessage('')
    try {
      await deletePositionHistory(id, token)
      setRecords((current) => current.filter((r) => r.id !== id))
      toast.success('Đã xóa lịch sử chức vụ thành công. thành công!')
      setNotice('Đã xóa lịch sử chức vụ thành công..')
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi xóa lịch sử chức vụ.')
    } finally {
      setPendingDeleteId('')
    }
  }

  return (
    <div className="page-canvas min-h-screen">
      <PageHeader items={breadcrumbs} />
      <main className="px-4 py-5 sm:px-6">
        <div className="mx-auto max-w-6xl">
          {/* Lock Banner */}
          <ProfileLockBanner isPending={isPending} isApproved={isApproved} />

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                Lịch sử chức vụ, chức danh, đơn vị công tác
              </h1>
              <p className="mt-1 text-sm text-slate-500">Quyết định bổ nhiệm, điều động, luân chuyển</p>
            </div>
            {!isLocked && (
            <button
              type="button"
              disabled={loading || !employeeId}
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#1e3a8a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Thêm mới
            </button>
          )}
          </div>

          {/* Thông báo thành công */}
          {notice ? (
            <div
              role="status"
              className="mb-4 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice('')}
                className="text-xs font-semibold hover:underline"
              >
                Đóng
              </button>
            </div>
          ) : null}

          {/* Thông báo lỗi */}
          {errorMessage ? (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage('')}
                className="text-xs font-semibold hover:underline"
              >
                Đóng
              </button>
            </div>
          ) : null}

          <section className="overflow-hidden rounded-md border border-[#e6e8ee] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <PositionHistoryTable
              records={rows}
              readOnly={isLocked}
              loading={loading}
              pendingDeleteId={pendingDeleteId}
              onEdit={openEdit}
              onAskDelete={setPendingDeleteId}
              onConfirmDelete={confirmDelete}
              onCancelDelete={() => setPendingDeleteId('')}
            />
          </section>
        </div>
      </main>

      {draft ? (
        <PositionHistoryForm
          draft={draft}
          errors={errors}
          submitting={submitting}
          onChange={(next) => {
            setDraft(next)
            setErrors({})
          }}
          onSubmit={saveRecord}
          onClose={closeForm}
        />
      ) : null}
    </div>
  )
}
