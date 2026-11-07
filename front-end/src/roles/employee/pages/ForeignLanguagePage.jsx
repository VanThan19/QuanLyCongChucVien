import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import PageHeader from '@/shared/components/PageHeader'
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

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile' },
  { label: 'Ngoại ngữ', icon: 'profile', current: true },
]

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
    <div className="page-canvas min-h-screen">
      <PageHeader items={breadcrumbs} />
      <main className="px-4 py-5 sm:px-6">
        <div className="mx-auto max-w-6xl">
          {/* Lock Banner */}
          <ProfileLockBanner isPending={isPending} isApproved={isApproved} />

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Cập nhật thông tin ngoại ngữ</h1>
              <p className="mt-1 text-sm text-slate-500">Chứng chỉ ngoại ngữ theo trình độ A, B, C, D hoặc tương đương</p>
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
        </div>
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
