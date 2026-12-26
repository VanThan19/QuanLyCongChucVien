import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock3,
  FilePlus2,
  Pencil,
  Plus,
  Save,
  Send,
  X,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useToast } from '@/shared/toast/ToastContext'
import ProfileLockBanner from '../components/ProfileLockBanner'
import { ProfileSkeleton } from '@/shared/components/Skeleton'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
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
  keepPortraitPreview,
  mapApiFieldErrors,
  toEmployeeRequest,
  toFormProfile,
} from '../api/personalProfileMap'
import PortraitPhoto from '../components/PortraitPhoto'
import ProfileFormField from '../components/ProfileFormField'
import ProfileFormSection from '../components/ProfileFormSection'
import { personalProfileSections } from '../data/personalProfileForm'
import { formatDateTime } from '@/shared/utils/date'
import { confirmDialog } from '@/shared/utils/confirmDialog'

function ProfileStatusBadge({ status }) {
  switch (status) {
    case 'PENDING':
      return (
        <span className="inline-block rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0 text-xs font-medium text-amber-800 leading-5">
          Đang chờ thẩm tra
        </span>
      )
    case 'APPROVED':
    case 'ACTIVE':
      return (
        <span className="inline-block rounded-md border border-gray-800 bg-gray-800 px-1.5 py-0 text-xs font-medium text-white leading-5">
          Đã duyệt chính thức
        </span>
      )
    case 'REJECTED':
      return (
        <span className="inline-block rounded-md border border-rose-300 bg-rose-50 px-1.5 py-0 text-xs font-medium text-rose-700 leading-5">
          Bị từ chối thẩm tra
        </span>
      )
    case 'DRAFT':
    default:
      return (
        <span className="inline-block rounded-md border border-gray-300 bg-gray-100 px-1.5 py-0 text-xs font-medium text-gray-700 leading-5">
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
  const location = useLocation()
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
  const isEditWindowActive = Boolean(source?.isEditWindowActive)
  const canEditDirectly = isDraft || isEditWindowActive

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

  useEffect(() => {
    if ((location.search.includes('edit=true') || location.hash === '#edit') && source && !editing) {
      if (canEditDirectly) {
        startEditing()
      } else {
        toast.error('Hồ sơ đã được duyệt và đang khóa. Cần được Trưởng đơn vị hoặc Phòng TCCB mở quyền chỉnh sửa có thời hạn.')
      }
    }
  }, [location.search, location.hash, source, canEditDirectly])

  function startEditing() {
    if (!canEditDirectly) {
      toast.error('Hồ sơ đã được duyệt và đang khóa an toàn. Vui lòng liên hệ Trưởng đơn vị hoặc Phòng TCCB để được mở cổng chỉnh sửa.')
      return
    }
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
    const checkErrors = validate(cleanDraft(profile))
    const missingRequired = []
    if (!profile.fullName?.trim()) missingRequired.push('Họ và tên khai sinh')
    if (!profile.dateOfBirth?.trim()) missingRequired.push('Ngày sinh')
    if (!profile.gender?.trim()) missingRequired.push('Giới tính')
    if (!profile.birthPlace?.trim()) missingRequired.push('Nơi sinh')
    if (!profile.hometown?.trim()) missingRequired.push('Quê quán')
    if (!profile.permanentAddress?.trim()) missingRequired.push('Hộ khẩu thường trú')
    if (!profile.identityNumber?.trim()) missingRequired.push('Số CCCD')

    if (missingRequired.length > 0 || Object.keys(checkErrors).length > 0) {
      const msg =
        missingRequired.length > 0
          ? `Chưa thể nộp hồ sơ thẩm tra. Vui lòng điền đủ: ${missingRequired.join(', ')}.`
          : 'Thông tin hồ sơ còn trường chưa hợp lệ, vui lòng kiểm tra lại trước khi nộp.'
      toast.error(msg)
      setSaveError(msg)
      return
    }

    const confirmed = await confirmDialog(
      'Bạn có chắc chắn muốn nộp hồ sơ lý lịch này lên Phòng Nhân sự để thẩm tra?\n\nSau khi nộp, hệ thống sẽ tạm khóa chỉnh sửa trực tiếp cho đến khi có kết quả xét duyệt.', { danger: true })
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
    if (!editing || saving || (!source?.employeeId && !creating)) return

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
            }),
            token,
          )
        : await updateEmployee(source.employeeId, toEmployeeRequest(cleaned, source), token)
      if (!updated?.employeeId) {
        throw new Error('Phản hồi hồ sơ không hợp lệ.')
      }
      // Ghi nhận ngay, để ảnh tải lên lỗi thì lần lưu sau không bị coi là hồ sơ cũ
      setSource((current) => ({ ...updated, rejectReason: updated.rejectReason ?? current?.rejectReason }))

      let finalEmployee = updated
      if (portraitFile) {
        finalEmployee = await uploadPortrait(updated.employeeId, portraitFile, token)
      } else if (portraitRemoved) {
        finalEmployee = await deletePortrait(updated.employeeId, token)
      }

      setPortraitFile(null)
      setPortraitRemoved(false)
      const next = keepPortraitPreview(toFormProfile(finalEmployee), cleaned)
      // Lý do trả lại chỉ có khi đọc hồ sơ, giữ lại cho tới lúc nộp lại
      setSource((current) =>
        finalEmployee.profileStatus === 'REJECTED'
          ? { ...finalEmployee, rejectReason: finalEmployee.rejectReason ?? current?.rejectReason }
          : finalEmployee,
      )
      setProfile(next)
      setDraft(next)
      setEditing(false)
      setErrors({})
      const waitingReview = finalEmployee.profileStatus === 'PENDING'
      toast.success('Đã lưu thông tin hồ sơ cá nhân thành công!')
      setNotice(
        waitingReview
          ? 'Đã lưu. Hồ sơ chuyển sang chờ duyệt lại vì vừa có thay đổi.'
          : 'Đã lưu thông tin hồ sơ cá nhân.',
      )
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
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-gray-800 antialiased">
      <form onSubmit={saveProfile} aria-busy={loading || saving}>
        <EnterpriseHeader
          title={
            <span className="inline-flex items-center gap-2 flex-wrap">
              <span>Thông tin chung hồ sơ cá nhân</span>
              {!loading && source ? <ProfileStatusBadge status={currentStatus} /> : null}
            </span>
          }
          subtitle={
            loading
              ? 'Đang tải thông tin cá nhân...'
              : profile.fullName
                ? `${profile.fullName} · Mẫu lý lịch 2C-BNV/2008`
                : 'Mẫu lý lịch 2C-BNV/2008'
          }
          actions={
            editing ? (
              <div key="edit-actions" className="flex items-center gap-2">
                <button
                  key="btn-cancel-edit"
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Hủy
                </button>
                <button
                  key="btn-save-edit"
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-800"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  {saving ? 'Đang lưu...' : 'Lưu thông tin'}
                </button>
              </div>
            ) : missingProfile ? (
              <button
                key="btn-create-profile"
                type="button"
                onClick={startCreating}
                className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Thêm mới hồ sơ
              </button>
            ) : (
              <div key="view-actions" className="flex items-center gap-2">
                {isDraft && source ? (
                  <button
                    key="btn-submit-profile"
                    type="button"
                    disabled={submittingProfile || loading}
                    onClick={handleSendForReview}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-800 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {submittingProfile ? 'Đang nộp...' : 'Nộp hồ sơ'}
                  </button>
                ) : null}
                {canEditDirectly ? (
                  <button
                    key="btn-start-edit"
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      startEditing()
                    }}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                      isEditWindowActive
                        ? 'bg-amber-700 text-white hover:bg-amber-800'
                        : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    {isEditWindowActive ? 'Chỉnh sửa (Đang mở cổng)' : 'Chỉnh sửa'}
                  </button>
                ) : (
                  <button
                    key="btn-locked-profile"
                    type="button"
                    onClick={() => {
                      toast.error(
                        'Hồ sơ đã được phê duyệt và đang khóa an toàn. Vui lòng liên hệ Trưởng đơn vị hoặc Phòng TCCB để được mở cổng chỉnh sửa có thời hạn.',
                      )
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-100 px-2.5 py-1.5 text-xs font-medium text-gray-400 cursor-not-allowed"
                    title="Hồ sơ đang khóa. Cần Trưởng đơn vị hoặc Phòng TCCB mở quyền."
                  >
                    Đang khóa
                  </button>
                )}
              </div>
            )
          }
        />

        <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-2.5 space-y-2.5">
          {/* Banner thông báo đếm ngược thời hạn chỉnh sửa hồ sơ */}
          {isEditWindowActive ? (
            <div className="border border-amber-300 border-l-4 border-l-amber-600 bg-amber-50/70 px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-start gap-2">
                <Clock3 className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Cổng chỉnh sửa hồ sơ đang MỞ</span>{' '}
                  <span className="px-1.5 py-0 rounded-md bg-white border border-amber-300 text-amber-800 text-xs font-medium">
                    {source.remainingDays > 0
                      ? `Còn ${source.remainingDays} ngày ${source.remainingHours ? source.remainingHours % 24 : 0} giờ`
                      : `Còn ${source.remainingHours || 0} giờ`}
                  </span>
                  <span className="ml-2 text-amber-900">
                    (Đến {formatDateTime(source.editWindowUntil)}
                    {source.editUnlockReason ? ` • ${source.editUnlockReason}` : ''})
                  </span>
                </div>
              </div>
              {!editing ? (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-800"
                >
                  <Pencil className="h-3 w-3" />
                  Chỉnh sửa ngay
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Banner thông báo trạng thái vòng đời hồ sơ */}
          {currentStatus === 'REJECTED' && source ? (
            <ProfileLockBanner isRejected rejectReason={source.rejectReason} />
          ) : null}

          {isPending && !isEditWindowActive ? (
            <div className="flex items-center gap-2 border border-amber-300 border-l-4 border-l-amber-600 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-900">
              <Clock3 className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Hồ sơ đang trong quá trình thẩm tra bởi Phòng Nhân sự. Hệ thống <strong>tạm khóa chỉnh sửa trực tiếp</strong> cho đến khi có kết quả xét duyệt.
              </span>
            </div>
          ) : null}

          {isApproved && !isEditWindowActive ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-gray-300 border-l-4 border-l-gray-800 bg-white px-3.5 py-2 text-xs text-gray-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-gray-700" />
                <span>
                  Hồ sơ lý lịch đã được <strong>phê duyệt chính thức và đang khóa an toàn</strong>.
                </span>
              </div>
              <Link
                to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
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
                  {section.id === 'salary' ? (
                    <p className="text-sm text-slate-600 md:col-span-6">
                      Bậc, hệ số và phụ cấp do Phòng TCCB ghi theo quyết định lương.{' '}
                      <Link
                        to="/employee/ho-so-ca-nhan/luong-thi-dua"
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Xem diễn biến lương
                      </Link>
                    </p>
                  ) : null}
                </ProfileFormSection>
              ))}
            </div>
          ) : null}
      </main>
      </form>
    </div>
  )
}