import { useEffect, useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import PageHeader from '@/shared/components/PageHeader'
import { useToast } from '@/shared/toast/ToastContext'
import { useProfileStatus } from '../hooks/useProfileStatus'
import ProfileLockBanner from '../components/ProfileLockBanner'
import { useAuth } from '@/shared/auth/useAuth'
import { resolveEmployeeId } from '../api/personalProfileApi'
import {
  createTrainingHistory,
  deleteTrainingHistory,
  getTrainingHistories,
  updateTrainingHistory,
} from '../api/trainingHistoryApi'
import TrainingRecordForm from '../components/TrainingRecordForm'
import TrainingRecordTable from '../components/TrainingRecordTable'
import { sortTrainingRecords } from '../data/trainingHistory'

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile' },
  { label: 'Quá trình đào tạo', icon: 'profile', current: true },
]

const emptyDraft = {
  id: '',
  schoolName: '',
  major: '',
  startMonth: '',
  endMonth: '',
  trainingForm: '',
  credential: '',
  notes: '',
}

function validate(draft) {
  const errors = {}
  if (!draft.schoolName.trim()) errors.schoolName = 'Nhập tên trường.'
  if (!draft.major.trim()) errors.major = 'Nhập chuyên ngành đào tạo, bồi dưỡng.'
  if (!draft.startMonth) errors.startMonth = 'Chọn tháng bắt đầu.'
  if (draft.endMonth && draft.startMonth && draft.endMonth < draft.startMonth) {
    errors.endMonth = 'Tháng kết thúc phải sau tháng bắt đầu.'
  }
  if (!draft.trainingForm) errors.trainingForm = 'Chọn hình thức đào tạo.'
  if (!draft.credential.trim()) errors.credential = 'Nhập văn bằng, chứng chỉ, trình độ.'
  return errors
}

export default function TrainingHistoryPage() {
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

  // Khi vào trang → xác định employeeId → GET /api/employees/{employeeId}/training-histories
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
        const data = await getTrainingHistories(empId, token, controller.signal)
        if (active) {
          setRecords(data)
        }
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setErrorMessage(err?.message || 'Không thể tải danh sách quá trình đào tạo.')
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

  const rows = sortTrainingRecords(records)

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

  // Thêm mới (POST) hoặc Cập nhật (PUT)
  async function saveRecord(event) {
    event.preventDefault()
    const cleaned = {
      ...draft,
      schoolName: draft.schoolName ? draft.schoolName.trim() : '',
      major: draft.major ? draft.major.trim() : '',
      credential: draft.credential ? draft.credential.trim() : '',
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
        // PUT /api/training-histories/{id}
        const updated = await updateTrainingHistory(cleaned.id, cleaned, token)
        setRecords((current) => current.map((r) => (r.id === updated.id ? updated : r)))
        toast.success('Đã cập nhật quá trình đào tạo thành công. thành công!')
        setNotice('Đã cập nhật quá trình đào tạo thành công..')
      } else {
        // POST /api/employees/{employeeId}/training-histories
        if (!employeeId) {
          throw new Error('Chưa xác định được mã cán bộ để thêm quá trình đào tạo.')
        }
        const created = await createTrainingHistory(employeeId, cleaned, token)
        setRecords((current) => [...current, created])
        toast.success('Đã thêm quá trình đào tạo thành công. thành công!')
        setNotice('Đã thêm quá trình đào tạo thành công..')
      }
      setDraft(null)
      setErrors({})
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi lưu quá trình đào tạo.')
    } finally {
      setSubmitting(false)
    }
  }

  // Xóa (DELETE)
  async function confirmDelete(id) {
    setNotice('')
    setErrorMessage('')
    try {
      await deleteTrainingHistory(id, token)
      setRecords((current) => current.filter((r) => r.id !== id))
      toast.success('Đã xóa quá trình đào tạo thành công. thành công!')
      setNotice('Đã xóa quá trình đào tạo thành công..')
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi xóa quá trình đào tạo.')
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
              <h1 className="text-xl font-semibold text-slate-900">Quá trình đào tạo</h1>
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

          {/* Loading hoặc Danh sách */}
          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-[#e6e8ee] bg-white py-14 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <Loader2 className="h-8 w-8 animate-spin text-brand" />
              <p className="mt-3 text-sm text-slate-500">Đang tải danh sách quá trình đào tạo...</p>
            </div>
          ) : (
            <section className="overflow-hidden rounded-md border border-[#e6e8ee] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <TrainingRecordTable
                records={rows}
              readOnly={isLocked}
                pendingDeleteId={pendingDeleteId}
                onEdit={openEdit}
                onAskDelete={setPendingDeleteId}
                onConfirmDelete={confirmDelete}
                onCancelDelete={() => setPendingDeleteId('')}
              />
            </section>
          )}
        </div>
      </main>

      {draft ? (
        <TrainingRecordForm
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
