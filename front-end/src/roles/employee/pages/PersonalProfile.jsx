import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FileEdit,
  FileText,
  GraduationCap,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react'
import PageHeader from '@/shared/components/PageHeader'
import { Skeleton } from '@/shared/components/Skeleton'
import { useAuth } from '@/shared/auth/useAuth'
import { getEmployee, resolveEmployeeId } from '../api/personalProfileApi'
import { getProfileUpdateRequests } from '../api/profileUpdateRequestApi'
import ProfileCard from '../components/ProfileCard'
import { profileSections } from '../data/profileSections'

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile', current: true },
]

const REQUIRED_FIELDS = [
  { key: 'birthName', label: 'Họ và tên khai sinh' },
  { key: 'dateOfBirth', label: 'Ngày sinh' },
  { key: 'gender', label: 'Giới tính' },
  { key: 'birthPlace', label: 'Nơi sinh' },
  { key: 'hometown', label: 'Quê quán' },
  { key: 'permanentAddress', label: 'Hộ khẩu thường trú' },
  { key: 'identityNumber', label: 'Số CCCD' },
  { key: 'recruitmentDate', label: 'Ngày tuyển dụng' },
  { key: 'currentPosition', label: 'Chức vụ hiện tại' },
  { key: 'educationLevel', label: 'Trình độ giáo dục phổ thông' },
  { key: 'highestQualification', label: 'Trình độ chuyên môn' },
  { key: 'portraitPhoto', label: 'Ảnh chân dung 4x6' },
]

function calculateCompleteness(profile) {
  if (!profile) return { percentage: 0, missing: [] }
  let filledCount = 0
  const missing = []

  for (const item of REQUIRED_FIELDS) {
    const val = profile[item.key]
    if (val && String(val).trim() !== '') {
      filledCount++
    } else {
      missing.push(item.label)
    }
  }

  const percentage = Math.round((filledCount / REQUIRED_FIELDS.length) * 100)
  return { percentage, missing }
}

function calculateTenure(recruitmentDate) {
  if (!recruitmentDate) return 'Chưa cập nhật'
  const start = new Date(recruitmentDate)
  if (isNaN(start.getTime())) return 'Chưa cập nhật'
  const diffYears = (new Date() - start) / (1000 * 60 * 60 * 24 * 365.25)
  const years = Math.floor(diffYears)
  const months = Math.floor((diffYears - years) * 12)
  if (years <= 0) return `${months} tháng`
  return `${years} năm ${months > 0 ? `${months} th` : ''}`
}

function formatDate(dateStr) {
  if (!dateStr) return '---'
  const [y, m, d] = String(dateStr).slice(0, 10).split('-')
  if (!y || !m || !d) return dateStr
  return `${d}/${m}/${y}`
}

export default function PersonalProfile() {
  const { user, token } = useAuth()
  const [profile, setProfile] = useState(null)
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadDashboard() {
      if (!token) {
        setLoading(false)
        return
      }
      setLoading(true)
      setError('')

      try {
        let empId = Number(user?.employeeId)
        if (!Number.isInteger(empId) || empId <= 0) {
          empId = await resolveEmployeeId(user, token, controller.signal)
        }

        if (!active) return
        if (!empId) {
          setLoading(false)
          return
        }

        // Tải đồng thời thông tin hồ sơ và danh sách yêu cầu cập nhật gần nhất
        const [empData, reqsData] = await Promise.allSettled([
          getEmployee(empId, token, controller.signal),
          getProfileUpdateRequests(empId, token, controller.signal),
        ])

        if (!active) return

        if (empData.status === 'fulfilled') {
          setProfile(empData.value)
        }
        if (reqsData.status === 'fulfilled') {
          setRequests(reqsData.value.slice(0, 3)) // Lấy 3 yêu cầu mới nhất
        }
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setError(err?.message || 'Không thể tải dữ liệu bảng điều khiển.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()
    return () => {
      active = false
      controller.abort()
    }
  }, [user, token])

  const completeness = calculateCompleteness(profile)
  const status = profile?.profileStatus || 'DRAFT'
  const portraitUrl = profile?.employeeId ? `/api/employees/${profile.employeeId}/portrait` : null

  return (
    <div className="page-canvas min-h-screen">
      <PageHeader items={breadcrumbs} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header Chào Mừng */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200/80 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Bảng điều khiển Hồ sơ cán bộ
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Chào mừng,{' '}
              <strong className="text-slate-800">
                {profile?.birthName || user?.fullName || 'Đồng chí cán bộ'}
              </strong>
              . Theo dõi tiến độ, xem lý lịch và gửi yêu cầu bổ sung thông tin.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/employee/ho-so-ca-nhan/ly-lich-vien-chuc"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-brand hover:text-brand"
            >
              <FileText className="h-4 w-4 text-blue-600" />
              Xem Mẫu 2C
            </Link>
            <Link
              to="/employee/ho-so-ca-nhan/thong-tin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1e3a8a]"
            >
              <UserCheck className="h-4 w-4" />
              Hồ sơ cá nhân
            </Link>
          </div>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="space-y-6">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Executive Identity Card & Profile Completion Banner */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-br from-white via-slate-50/50 to-blue-50/30 p-6 shadow-sm">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                {/* Profile Identity Details */}
                <div className="flex items-center gap-5">
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 border-white shadow-md bg-slate-100 flex items-center justify-center">
                    {portraitUrl ? (
                      <img
                        src={portraitUrl}
                        alt="Ảnh chân dung"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <User className="h-8 w-8 text-slate-400" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-slate-900">
                        {profile?.birthName || 'Chưa thiết lập họ tên'}
                      </h2>
                      {status === 'APPROVED' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Đã phê duyệt
                        </span>
                      ) : status === 'PENDING' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                          <Clock className="h-3 w-3" />
                          Đang thẩm tra
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                          <FileEdit className="h-3 w-3" />
                          Bản nháp
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-mono">
                      Mã viên chức: {profile?.employeeCode || user?.username || '---'}
                    </p>
                    <p className="text-xs text-slate-600">
                      Chức vụ: <strong>{profile?.currentPosition || 'Chưa cập nhật'}</strong>
                      {profile?.recruitmentAgency ? ` • ${profile.recruitmentAgency}` : ''}
                    </p>
                  </div>
                </div>

                {/* Profile Completeness Meter */}
                <div className="w-full lg:max-w-sm rounded-xl border border-blue-100 bg-white/90 p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-slate-700">
                      <Sparkles className="h-4 w-4 text-brand" />
                      Mức độ hoàn thiện hồ sơ
                    </span>
                    <span className="text-brand text-sm font-bold">
                      {completeness.percentage}%
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-500"
                      style={{ width: `${completeness.percentage}%` }}
                    />
                  </div>
                  {completeness.missing.length > 0 ? (
                    <p className="mt-2 text-[11px] text-slate-500 truncate">
                      Cần bổ sung: {completeness.missing.slice(0, 2).join(', ')}...
                    </p>
                  ) : (
                    <p className="mt-2 text-[11px] text-emerald-600 font-medium">
                      ✓ Hồ sơ đã điền đầy đủ các thông tin cốt lõi!
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Key Metrics Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex items-center gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Thâm niên công tác</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-800">
                    {calculateTenure(profile?.recruitmentDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
                <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Trình độ chuyên môn</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-800 truncate max-w-[170px]" title={profile?.highestQualification}>
                    {profile?.highestQualification || 'Chưa cập nhật'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
                <div className="rounded-lg bg-purple-50 p-2.5 text-purple-600">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Ngạch viên chức</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-800 truncate max-w-[170px]" title={profile?.civilServiceRank}>
                    {profile?.civilServiceRank || 'Chưa xếp ngạch'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
                <div className="rounded-lg bg-rose-50 p-2.5 text-rose-600">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Ngày vào Đảng</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-800">
                    {formatDate(profile?.partyJoinDate)}
                  </p>
                </div>
              </div>
            </div>

            {/* Recent Supplement Requests Feed */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <FileEdit className="h-4 w-4 text-brand" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Yêu cầu Bổ sung lý lịch gần đây
                  </h3>
                </div>
                <Link
                  to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Gửi yêu cầu mới
                </Link>
              </div>

              {requests.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Bạn chưa gửi yêu cầu bổ sung lý lịch nào.{' '}
                  <Link
                    to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
                    className="font-semibold text-brand hover:underline ml-1"
                  >
                    Gửi ngay
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {requests.map((req) => (
                    <div key={req.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {req.title}
                          </p>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              req.rawStatus === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : req.rawStatus === 'REJECTED'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Ngày gửi: {formatDate(req.submittedAt || req.createdAt)}
                          {req.reviewerNote ? ` • Ý kiến nhân sự: ${req.reviewerNote}` : ''}
                        </p>
                      </div>
                      <Link
                        to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
                        className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-brand hover:bg-slate-50 transition"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Danh mục các chuyên mục hồ sơ đầy đủ */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Danh mục thành phần hồ sơ
            </h3>
            <span className="text-xs text-slate-400">
              {profileSections.length} chuyên mục
            </span>
          </div>

          <section
            aria-label="Các mục hồ sơ"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3"
          >
            {profileSections.map((section) => (
              <ProfileCard
                key={section.id}
                title={section.title}
                to={section.path}
                icon={section.icon}
              />
            ))}
          </section>
        </div>
      </main>
    </div>
  )
}
