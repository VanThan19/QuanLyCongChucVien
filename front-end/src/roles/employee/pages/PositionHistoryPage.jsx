import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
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
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-gray-800 antialiased">
      <EnterpriseHeader
        title="Lịch sử chức vụ, chức danh, đơn vị công tác"
        subtitle="Quyết định bổ nhiệm, điều động, luân chuyển cán bộ công chức"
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

        <section className="overflow-hidden border border-gray-200 bg-white">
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
