import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import PageHeader from '@/shared/components/PageHeader'
import { useToast } from '@/shared/toast/ToastContext'
import { useProfileStatus } from '../hooks/useProfileStatus'
import ProfileLockBanner from '../components/ProfileLockBanner'
import { useAuth } from '@/shared/auth/useAuth'
import { resolveEmployeeId } from '../api/personalProfileApi'
import {
  createWorkHistory,
  deleteWorkHistory,
  getWorkHistories,
  updateWorkHistory,
} from '../api/workHistoryApi'
import WorkHistoryForm from '../components/WorkHistoryForm'
import WorkHistoryTable from '../components/WorkHistoryTable'
import { sortWorkRecords } from '../data/workHistory'

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile' },
  { label: 'Quá trình công tác', icon: 'profile', current: true },
]

const emptyDraft = {
  id: '',
  startMonth: '',
  endMonth: '',
  position: '',
  organization: '',
  jobDescription: '',
  notes: '',
}

function validate(draft) {
  const errors = {}
  if (!draft.startMonth) errors.startMonth = 'Chọn tháng bắt đầu.'
  if (draft.endMonth && draft.startMonth && draft.endMonth < draft.startMonth) {
    errors.endMonth = 'Tháng kết thúc phải sau tháng bắt đầu.'
  }
  if (!draft.position?.trim()) errors.position = 'Nhập chức danh, chức vụ.'
  if (!draft.organization?.trim()) errors.organization = 'Nhập đơn vị công tác.'
  return errors
}

export default function WorkHistoryPage() {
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
        const data = await getWorkHistories(empId, token, controller.signal)
        if (active) {
          setRecords(data)
        }
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setErrorMessage(err?.message || 'Không thể tải danh sách quá trình công tác.')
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

  const rows = sortWorkRecords(records)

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
      jobDescription: record.jobDescription || '',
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
      jobDescription: draft.jobDescription ? draft.jobDescription.trim() : '',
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
        const updated = await updateWorkHistory(cleaned.id, cleaned, token)
        setRecords((current) => current.map((r) => (r.id === updated.id ? updated : r)))
        toast.success('Đã cập nhật quá trình công tác thành công. thành công!')
        setNotice('Đã cập nhật quá trình công tác thành công..')
      } else {
        if (!employeeId) {
          throw new Error('Chưa xác định được mã cán bộ để thêm quá trình công tác.')
        }
        const created = await createWorkHistory(employeeId, cleaned, token)
        setRecords((current) => [...current, created])
        toast.success('Đã thêm quá trình công tác thành công. thành công!')
        setNotice('Đã thêm quá trình công tác thành công..')
      }
      setDraft(null)
      setErrors({})
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi lưu quá trình công tác.')
    } finally {
      setSubmitting(false)
    }
  }

  async function confirmDelete(id) {
    setNotice('')
    setErrorMessage('')
    try {
      await deleteWorkHistory(id, token)
      setRecords((current) => current.filter((r) => r.id !== id))
      toast.success('Đã xóa quá trình công tác thành công. thành công!')
      setNotice('Đã xóa quá trình công tác thành công..')
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi xóa quá trình công tác.')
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
              <h1 className="text-xl font-semibold text-slate-900">Quá trình công tác</h1>
              <p className="mt-1 text-sm text-slate-500">Mẫu lý lịch 2C-BNV/2008</p>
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
            <WorkHistoryTable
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
        <WorkHistoryForm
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
