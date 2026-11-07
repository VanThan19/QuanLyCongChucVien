import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock3,
  FilePlus2,
  FileText,
  Pencil,
  Plus,
  Save,
  Send,
  X,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useToast } from '@/shared/toast/ToastContext'
import { ProfileSkeleton } from '@/shared/components/Skeleton'
import PageHeader from '@/shared/components/PageHeader'
import { useAuth } from '@/shared/auth/useAuth'
import {
  createEmployee,
  deletePortrait,
  getEmployee,
  resolveEmployeeId,
  submitProfile,
  updateEmployee,
  uploadPortrait,
} from '../api/personalProfileApi'
import {
  createEmptyProfile,
  keepLocalFields,
  mapApiFieldErrors,
  toEmployeeRequest,
  toFormProfile,
} from '../api/personalProfileMap'
import PortraitPhoto from '../components/PortraitPhoto'
import ProfileFormField from '../components/ProfileFormField'
import ProfileFormSection from '../components/ProfileFormSection'
import { personalProfileSections } from '../data/personalProfileForm'

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile' },
  { label: 'Thông tin cá nhân', icon: 'profile', current: true },
]

function ProfileStatusBadge({ status }) {
  switch (status) {
    case 'PENDING':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
          Đang chờ thẩm tra
        </span>
      )
    case 'APPROVED':
    case 'ACTIVE':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Đã duyệt chính thức
        </span>
      )
    case 'REJECTED':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Bị từ chối thẩm tra
        </span>
      )
    case 'DRAFT':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Hồ sơ bản nháp
        </span>
      )
  }
}

function validate(draft) {
  const errors = {}
  if (!String(draft.fullName ?? '').trim()) {
    errors.fullName = 'Nhập họ và tên khai sinh.'
  }
  return errors
}

function cleanDraft(draft) {
  return Object.fromEntries(
    Object.entries(draft).map(([key, value]) => {
      if (key === 'portrait' || value == null) return [key, value ?? '']
      return [key, String(value).trim()]
    }),
  )
}

function focusFirstError(errors) {
  const firstName = Object.keys(errors)[0]
  if (!firstName) return
  document.getElementById(`profile-${firstName}`)?.focus()
}

export default function PersonalInfoPage() {
  const { token, user } = useAuth()
  const toast = useToast()
  const username = user?.username ?? ''
  const accountName = user?.fullName ?? ''
  const linkedEmployeeId = user?.employeeId ?? null
  const accountUnitId = Number(user?.unitId)
  const unitId = Number.isInteger(accountUnitId) && accountUnitId > 0 ? accountUnitId : null
  const [source, setSource] = useState(null)
  const [profile, setProfile] = useState(createEmptyProfile)
  const [draft, setDraft] = useState(createEmptyProfile)
  const [editing, setEditing] = useState(false)
  const [portraitFile, setPortraitFile] = useState(null)
  const [portraitRemoved, setPortraitRemoved] = useState(false)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [submittingProfile, setSubmittingProfile] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => {
      setNotice('')
    }, 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const values = editing ? draft : profile
  const creating = editing && !source
  const missingProfile = !loading && !loadError && !source && !editing

  const currentStatus = source?.profileStatus || 'DRAFT'
  const isDraft = currentStatus === 'DRAFT' || currentStatus === 'REJECTED'
  const isPending = currentStatus === 'PENDING'
  const isApproved = currentStatus === 'APPROVED' || currentStatus === 'ACTIVE'
  const canEdit = Boolean(source) && !loading && !loadError && !saving

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadProfile() {
      setLoading(true)
      setLoadError('')
      setSaveError('')
      setNotice('')
      setEditing(false)
      setPortraitFile(null)
      setPortraitRemoved(false)
      setErrors({})

      try {
        if (!token) {
          throw new Error('Bạn chưa đăng nhập hoặc token không hợp lệ.')
        }
        const employeeId = await resolveEmployeeId(
          { username, fullName: accountName, employeeId: linkedEmployeeId },
          token,
          controller.signal,
        )
        if (!active) return
        if (employeeId == null) {
          const empty = createEmptyProfile()
          setSource(null)
          setProfile(empty)
          setDraft(empty)
          return
        }
        const dto = await getEmployee(employeeId, token, controller.signal)
        if (!active) return
        const next = toFormProfile(dto)
        setSource(dto)
        setProfile(next)
        setDraft(next)
      } catch (error) {
        if (!active || error?.name === 'AbortError') return
        const empty = createEmptyProfile()
        setSource(null)
        setProfile(empty)
        setDraft(empty)
        if (error?.status === 404) return
        setLoadError(error?.message || 'Không tải được thông tin cá nhân.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProfile()
    return () => {
      active = false
      controller.abort()
    }
  }, [token, username, accountName, linkedEmployeeId])

  function startEditing() {
    setDraft({ ...profile })
    setPortraitFile(null)
    setPortraitRemoved(false)
    setErrors({})
    setNotice('')
    setSaveError('')
    setEditing(true)
  }

  function startCreating() {
    if (loading || saving || source) return
    const empty = createEmptyProfile()
    setProfile(empty)
    setDraft(empty)
    setPortraitFile(null)
    setPortraitRemoved(false)
    setErrors({})
    setNotice('')
    setSaveError('')
    setEditing(true)
  }

  function cancelEditing() {
    if (saving) return
    setDraft(source ? { ...profile } : createEmptyProfile())
    setPortraitFile(null)
    setPortraitRemoved(false)
    setErrors({})
    setSaveError('')
    setEditing(false)
  }

  function updateField(name, value) {
    setDraft((current) => ({ ...current, [name]: value }))
    setErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  async function handleSendForReview() {
    if (!source?.employeeId || submittingProfile || saving) return
    const confirmed = window.confirm(
      'Bạn có chắc chắn muốn nộp hồ sơ lý lịch này lên Phòng Nhân sự để thẩm tra?\n\nSau khi nộp, hệ thống sẽ tạm khóa chỉnh sửa trực tiếp cho đến khi có kết quả xét duyệt.',
    )
    if (!confirmed) return

    setSubmittingProfile(true)
    setSaveError('')
    setNotice('')
    try {
      const updated = await submitProfile(source.employeeId, token)
      setSource(updated)
      setProfile(toFormProfile(updated))
      setDraft(toFormProfile(updated))
      toast.success('Đã nộp hồ sơ lý lịch thẩm tra thành công! Đang chờ Nhân sự duyệt.')
      setNotice('Đã nộp hồ sơ lý lịch thẩm tra thành công.')
    } catch (error) {
      const msg = error?.message || 'Không thể nộp hồ sơ thẩm tra. Vui lòng thử lại.'
      toast.error(msg)
      setSaveError(msg)
    } finally {
      setSubmittingProfile(false)
    }
  }

  async function saveProfile(event) {
    event.preventDefault()
    if (saving || (!source?.employeeId && !creating)) return

    const cleaned = cleanDraft(draft)
    const nextErrors = validate(cleaned)
    if (Object.keys(nextErrors).length > 0) {
      setDraft(cleaned)
      setErrors(nextErrors)
      setSaveError('')
      focusFirstError(nextErrors)
      return
    }

    setSaving(true)
    setSaveError('')
    setNotice('')
    try {
      const updated = creating
        ? await createEmployee(
            toEmployeeRequest(cleaned, {
              unitId,
              employeeCode: username,
              profileStatus: 'DRAFT',
            }),
            token,
          )
        : await updateEmployee(source.employeeId, toEmployeeRequest(cleaned, source), token)
      if (!updated?.employeeId) {
        throw new Error('Phản hồi hồ sơ không hợp lệ.')
      }

      let finalEmployee = updated
      if (portraitFile) {
        finalEmployee = await uploadPortrait(updated.employeeId, portraitFile, token)
      } else if (portraitRemoved) {
        finalEmployee = await deletePortrait(updated.employeeId, token)
      }

      setPortraitFile(null)
      setPortraitRemoved(false)
      const next = keepLocalFields(toFormProfile(finalEmployee), cleaned)
      setSource(finalEmployee)
      setProfile(next)
      setDraft(next)
      setEditing(false)
      setErrors({})
      toast.success('Đã lưu thông tin hồ sơ cá nhân thành công!')
      setNotice('Đã lưu thông tin hồ sơ cá nhân.')
    } catch (error) {
      const mapped = mapApiFieldErrors(error?.fieldErrors)
      if (Object.keys(mapped.formErrors).length > 0) {
        setDraft(cleaned)
        setErrors(mapped.formErrors)
        focusFirstError(mapped.formErrors)
      }
      const extra = mapped.rest.length > 0 ? ` ${mapped.rest.join(' ')}` : ''
      setSaveError(`${error?.message || 'Không lưu được thông tin cá nhân.'}${extra}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-canvas min-h-screen">
      <PageHeader items={breadcrumbs} />
      <main className="px-4 py-5 sm:px-6">
        <form className="mx-auto max-w-6xl" onSubmit={saveProfile} aria-busy={loading || saving}>
          <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-[#f7f8fb]/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-semibold text-slate-900">Hồ sơ cá nhân</h1>
                {!loading && source ? <ProfileStatusBadge status={currentStatus} /> : null}
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {loading
                  ? 'Đang tải thông tin cá nhân...'
                  : profile.fullName
                    ? `${profile.fullName} · Mẫu lý lịch 2C-BNV/2008`
                    : 'Mẫu lý lịch 2C-BNV/2008'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {editing ? (
                <>
                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#1e3a8a]"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {saving ? 'Đang lưu...' : 'Lưu'}
                  </button>
                </>
              ) : missingProfile ? (
                <button
                  type="button"
                  onClick={startCreating}
                  className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#1e3a8a]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Thêm mới hồ sơ
                </button>
              ) : (
                <>
                  {isDraft && source ? (
                    <button
                      type="button"
                      disabled={submittingProfile || loading}
                      onClick={handleSendForReview}
                      className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-brand transition hover:bg-blue-100"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      {submittingProfile ? 'Đang nộp...' : 'Nộp hồ sơ thẩm tra'}
                    </button>
                  ) : null}
                  <button
                      type="button"
                      onClick={startEditing}
                      className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#1e3a8a]"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      Chỉnh sửa
                    </button>
                </>
              )}
            </div>
          </div>

          {/* Banner thông báo trạng thái vòng đời hồ sơ */}
          {isPending ? (
            <div className="mb-4 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
              <div className="flex items-center gap-2.5">
                <Clock3 className="h-5 w-5 shrink-0 text-amber-600" />
                <span>
                  Hồ sơ đang trong quá trình thẩm tra bởi Phòng Nhân sự. Hệ thống <strong>tạm khóa chỉnh sửa trực tiếp</strong> cho đến khi có kết quả xét duyệt.
                </span>
              </div>
            </div>
          ) : null}

          {isApproved ? (
            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-900">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>
                  Hồ sơ lý lịch đã được <strong>phê duyệt chính thức</strong>. Để đề nghị điều chỉnh hoặc cập nhật các mục thông tin, vui lòng gửi qua mục Bổ sung lý lịch.
                </span>
              </div>
              <Link
                to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
              >
                <FilePlus2 className="h-4 w-4" />
                Gửi yêu cầu bổ sung
              </Link>
            </div>
          ) : null}

          {loading ? <ProfileSkeleton /> : null}

          {missingProfile ? (
            <p
              role="status"
              className="mb-4 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"
            >
              Bạn chưa có hồ sơ cá nhân.
            </p>
          ) : null}

          {loadError ? (
            <p
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {loadError}
            </p>
          ) : null}

          {saveError ? (
            <p
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {saveError}
            </p>
          ) : null}

          {notice ? (
            <p
              role="status"
              className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {notice}
            </p>
          ) : null}

          {!loading && !loadError && (source || editing) ? (
            <div className="space-y-4">
              {personalProfileSections.map((section, index) => (
                <ProfileFormSection
                  key={section.id}
                  index={index}
                  title={section.title}
                  aside={
                    section.id === 'personal' ? (
                      <PortraitPhoto
                        value={values.portrait ?? ''}
                        editing={editing}
                        error={errors.portrait}
                        onChange={(next) => updateField('portrait', next)}
                        onFileChange={(file) => {
                          if (file) {
                            setPortraitFile(file)
                            setPortraitRemoved(false)
                          } else {
                            setPortraitFile(null)
                            setPortraitRemoved(true)
                          }
                        }}
                        onError={(message) => setErrors((current) => ({ ...current, portrait: message }))}
                      />
                    ) : null
                  }
                >
                  {section.fields.map((field) => (
                    <ProfileFormField
                      key={field.name}
                      field={field}
                      value={values[field.name] ?? ''}
                      editing={editing}
                      error={errors[field.name]}
                      onChange={updateField}
                    />
                  ))}
                </ProfileFormSection>
              ))}
            </div>
          ) : null}
        </form>
      </main>
    </div>
  )
}