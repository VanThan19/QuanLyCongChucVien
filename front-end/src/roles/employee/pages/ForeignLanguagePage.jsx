import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { useToast } from '@/shared/toast/ToastContext'
import { useProfileStatus } from '../hooks/useProfileStatus'
import ProfileLockBanner from '../components/ProfileLockBanner'
import { useAuth } from '@/shared/auth/useAuth'
import { resolveEmployeeId } from '../api/personalProfileApi'
import {
  createForeignLanguage,
  deleteForeignLanguage,
  getForeignLanguages,
  updateForeignLanguage,
} from '../api/foreignLanguageApi'
import ForeignLanguageForm from '../components/ForeignLanguageForm'
import ForeignLanguageTable from '../components/ForeignLanguageTable'
import { languageLevels, sortLanguageRecords } from '../data/foreignLanguages'

const emptyDraft = {
  id: '',
  language: '',
  level: '',
  issuer: '',
  year: '',
}

function validate(draft) {
  const errors = {}
  const currentYear = new Date().getFullYear()
  if (!draft.language.trim()) errors.language = 'Nhập tên ngoại ngữ.'
  if (!draft.level) errors.level = 'Chọn trình độ.'
  else if (!languageLevels.includes(draft.level)) errors.level = 'Trình độ không hợp lệ.'
  if (!draft.issuer.trim()) errors.issuer = 'Nhập nơi cấp chứng chỉ.'
  if (!draft.year) errors.year = 'Nhập năm cấp.'
  else if (!/^\d{4}$/.test(draft.year)) errors.year = 'Năm cấp gồm 4 chữ số.'
  else if (Number(draft.year) < 1950 || Number(draft.year) > currentYear) {
    errors.year = 'Năm cấp không hợp lệ.'
  }
  return errors
}

export default function ForeignLanguagePage() {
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
        const data = await getForeignLanguages(empId, token, controller.signal)
        if (active) {
          setRecords(data)
        }
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setErrorMessage(err?.message || 'Không thể tải danh sách thông tin ngoại ngữ.')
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

  const rows = sortLanguageRecords(records)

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
    setDraft({ ...record })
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
      language: draft.language ? draft.language.trim() : '',
      issuer: draft.issuer ? draft.issuer.trim() : '',
      year: draft.year ? draft.year.trim() : '',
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
        const updated = await updateForeignLanguage(cleaned.id, cleaned, token)
        setRecords((current) => current.map((r) => (r.id === updated.id ? updated : r)))
        toast.success('Đã cập nhật thông tin ngoại ngữ thành công. thành công!')
        setNotice('Đã cập nhật thông tin ngoại ngữ thành công..')
      } else {
        if (!employeeId) {
          throw new Error('Chưa xác định được mã cán bộ để thêm thông tin ngoại ngữ.')
        }
        const created = await createForeignLanguage(employeeId, cleaned, token)
        setRecords((current) => [...current, created])
        toast.success('Đã thêm thông tin ngoại ngữ thành công. thành công!')
        setNotice('Đã thêm thông tin ngoại ngữ thành công..')
      }
      setDraft(null)
      setErrors({})
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi lưu thông tin ngoại ngữ.')
    } finally {
      setSubmitting(false)
    }
  }

  async function confirmDelete(id) {
    setNotice('')
    setErrorMessage('')
    try {
      await deleteForeignLanguage(id, token)
      setRecords((current) => current.filter((r) => r.id !== id))
      toast.success('Đã xóa thông tin ngoại ngữ thành công. thành công!')
      setNotice('Đã xóa thông tin ngoại ngữ thành công..')
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi xóa thông tin ngoại ngữ.')
    } finally {
      setPendingDeleteId('')
    }
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-gray-800 antialiased">
      <EnterpriseHeader
        title="Trình độ ngoại ngữ"
        subtitle="Chứng chỉ ngoại ngữ theo chuẩn A, B, C, D hoặc khung năng lực tương đương"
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
          <ForeignLanguageTable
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
        <ForeignLanguageForm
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
