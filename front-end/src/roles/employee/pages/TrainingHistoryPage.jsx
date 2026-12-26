import { useEffect, useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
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
  const { isPending, isApproved, isLocked, isEditWindowActive, editWindowUntil, isRejected, rejectReason } =
    useProfileStatus()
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
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-gray-800 antialiased">
      <EnterpriseHeader
        title="Quá trình đào tạo, bồi dưỡng"
        subtitle="Mẫu lý lịch 2C-BNV/2008 · Chuyên môn nghiệp vụ, lý luận chính trị, quản lý nhà nước"
        actions={
          !isLocked && (
            <button
              type="button"
              disabled={loading || !employeeId}
              onClick={openCreate}
              className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Thêm mới
            </button>
          )
        }
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-2.5 space-y-2.5">
        <ProfileLockBanner
          isPending={isPending}
          isApproved={isApproved}
          isEditWindowActive={isEditWindowActive}
          editWindowUntil={editWindowUntil}
          isRejected={isRejected}
          rejectReason={rejectReason}
        />

        {notice ? (
          <div
            role="status"
            className="flex items-center justify-between border border-gray-300 border-l-4 border-l-blue-700 bg-white px-3.5 py-2 text-xs text-gray-800"
          >
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} className="text-xs font-medium text-blue-700 hover:underline">
              Đóng
            </button>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-center justify-between border border-rose-300 border-l-4 border-l-rose-700 bg-rose-50 px-3.5 py-2 text-xs text-rose-800"
          >
            <span>{errorMessage}</span>
            <button type="button" onClick={() => setErrorMessage('')} className="text-xs font-medium hover:underline">
              Đóng
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="flex flex-col items-center justify-center border border-gray-200 bg-white py-12">
            <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
            <p className="mt-2 text-xs text-gray-500">Đang tải danh sách quá trình đào tạo...</p>
          </div>
        ) : (
          <section className="overflow-hidden border border-gray-200 bg-white">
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
