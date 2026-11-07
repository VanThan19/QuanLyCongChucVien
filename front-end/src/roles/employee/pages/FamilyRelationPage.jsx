import { useEffect, useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import PageHeader from '@/shared/components/PageHeader'
import { useToast } from '@/shared/toast/ToastContext'
import { useProfileStatus } from '../hooks/useProfileStatus'
import ProfileLockBanner from '../components/ProfileLockBanner'
import { useAuth } from '@/shared/auth/useAuth'
import { resolveEmployeeId } from '../api/personalProfileApi'
import {
  createFamilyRelation,
  deleteFamilyRelation,
  getFamilyRelations,
  updateFamilyRelation,
} from '../api/familyRelationApi'
import FamilyMemberForm from '../components/FamilyMemberForm'
import FamilyMemberTable from '../components/FamilyMemberTable'
import { familyGroups, sortFamilyMembers } from '../data/familyRelations'

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile' },
  { label: 'Quan hệ gia đình', icon: 'profile', current: true },
]

const emptyDraft = {
  id: '',
  groupId: 'self',
  relation: '',
  fullName: '',
  birthYear: '',
  occupation: '',
  workplace: '',
  address: '',
  details: '',
}

function validate(draft) {
  const errors = {}
  if (!draft.relation) errors.relation = 'Chọn mối quan hệ.'
  if (!draft.fullName.trim()) errors.fullName = 'Nhập họ và tên.'
  if (draft.birthYear && !/^\d{4}$/.test(draft.birthYear)) {
    errors.birthYear = 'Năm sinh gồm 4 chữ số.'
  } else if (draft.birthYear) {
    const year = Number(draft.birthYear)
    if (year < 1800 || year > 2200) errors.birthYear = 'Năm sinh không hợp lệ (1800 - 2200).'
  }
  return errors
}

export default function FamilyRelationPage() {
  const { user, token } = useAuth()
  const toast = useToast()
  const { isPending, isApproved, isLocked } = useProfileStatus()
  const [employeeId, setEmployeeId] = useState(null)
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [draft, setDraft] = useState(null)
  const [errors, setErrors] = useState({})
  const [pendingDeleteId, setPendingDeleteId] = useState('')
  const [notice, setNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  // 1. Khi vào trang → xác định employeeId và gọi GET /api/employees/{employeeId}/family-relations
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
        const data = await getFamilyRelations(empId, token, controller.signal)
        if (active) {
          setMembers(data)
        }
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setErrorMessage(err?.message || 'Không thể tải danh sách quan hệ gia đình.')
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

  function openCreate(groupId = 'self') {
    setErrors({})
    setNotice('')
    setErrorMessage('')
    setPendingDeleteId('')
    setDraft({ ...emptyDraft, groupId })
  }

  function openEdit(member) {
    setErrors({})
    setNotice('')
    setErrorMessage('')
    setPendingDeleteId('')
    setDraft({
      ...emptyDraft,
      ...member,
      occupation: member.occupation || '',
      workplace: member.workplace || '',
      address: member.address || '',
      details: member.details || '',
    })
  }

  function closeForm() {
    if (submitting) return
    setDraft(null)
    setErrors({})
  }

  // 2 & 3. Thêm mới (POST) và Cập nhật (PUT)
  async function saveMember(event) {
    event.preventDefault()
    const cleaned = {
      ...draft,
      fullName: draft.fullName ? draft.fullName.trim() : '',
      occupation: draft.occupation ? draft.occupation.trim() : '',
      workplace: draft.workplace ? draft.workplace.trim() : '',
      address: draft.address ? draft.address.trim() : '',
      details: draft.details ? draft.details.trim() : '',
      birthYear: draft.birthYear ? draft.birthYear.trim() : '',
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
        // PUT /api/family-relations/{id}
        const updated = await updateFamilyRelation(cleaned.id, cleaned, token)
        setMembers((current) => current.map((member) => (member.id === updated.id ? updated : member)))
        toast.success('Đã cập nhật thông tin người thân thành công. thành công!')
        setNotice('Đã cập nhật thông tin người thân thành công..')
      } else {
        // POST /api/employees/{employeeId}/family-relations
        if (!employeeId) {
          throw new Error('Chưa xác định được mã cán bộ để thêm quan hệ gia đình.')
        }
        const created = await createFamilyRelation(employeeId, cleaned, token)
        setMembers((current) => [...current, created])
        toast.success('Đã thêm người thân thành công. thành công!')
        setNotice('Đã thêm người thân thành công..')
      }
      setDraft(null)
      setErrors({})
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi lưu thông tin người thân.')
    } finally {
      setSubmitting(false)
    }
  }

  // 4. Xóa (DELETE)
  async function confirmDelete(id) {
    setNotice('')
    setErrorMessage('')
    try {
      // DELETE /api/family-relations/{id}
      await deleteFamilyRelation(id, token)
      setMembers((current) => current.filter((member) => member.id !== id))
      toast.success('Đã xóa người thân thành công. thành công!')
      setNotice('Đã xóa người thân thành công..')
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi xóa người thân.')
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
              <h1 className="text-xl font-semibold text-slate-900">Quan hệ gia đình</h1>
              <p className="mt-1 text-sm text-slate-500">Mẫu lý lịch 2C-BNV/2008</p>
            </div>
            {!isLocked && (
            <button
              type="button"
              disabled={loading || !employeeId}
              onClick={() => openCreate('self')}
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

          {/* Hiển thị Loading hoặc Danh sách bảng */}
          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-[#e6e8ee] bg-white py-14 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <Loader2 className="h-8 w-8 animate-spin text-brand" />
              <p className="mt-3 text-sm text-slate-500">Đang tải danh sách quan hệ gia đình...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {familyGroups.map((group, index) => {
                const rows = sortFamilyMembers(members.filter((member) => member.groupId === group.id))
                return (
                  <section
                    key={group.id}
                    className="overflow-hidden rounded-md border border-[#e6e8ee] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                  >
                    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-brand">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div>
                          <h2 className="text-sm font-semibold text-slate-900">{group.title}</h2>
                          <p className="text-xs text-slate-500">{group.description}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!employeeId}
                        onClick={() => openCreate(group.id)}
                        className="text-sm font-medium text-brand hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Thêm vào nhóm
                      </button>
                    </header>
                    <FamilyMemberTable
                      members={rows}
                      pendingDeleteId={pendingDeleteId}
                      onEdit={openEdit}
                      onAskDelete={setPendingDeleteId}
                      onConfirmDelete={confirmDelete}
                      onCancelDelete={() => setPendingDeleteId('')}
                    />
                  </section>
                )
              })}
            </div>
          )}
        </div>
      </main>

      {draft ? (
        <FamilyMemberForm
          draft={draft}
          errors={errors}
          submitting={submitting}
          onChange={(next) => {
            setDraft(next)
            setErrors({})
          }}
          onSubmit={saveMember}
          onClose={closeForm}
        />
      ) : null}
    </div>
  )
}
