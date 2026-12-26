import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  User,
  UserCheck,
} from 'lucide-react'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import StatsBar from '@/shared/components/StatsBar'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import { Skeleton } from '@/shared/components/Skeleton'
import LoadError from '@/shared/components/LoadError'
import { useAuth } from '@/shared/auth/useAuth'
import { staffCategoryLabel } from '@/shared/data/staffCategory'
import { getEmployee, resolveEmployeeId } from '../api/personalProfileApi'
import { getProfileUpdateRequests } from '../api/profileUpdateRequestApi'
import { getStaffRecord } from '../api/staffRecordApi'
import { getDigitalFiles } from '../api/digitalFileApi'
import { profileSections } from '../data/profileSections'
import PortraitImage from '../components/PortraitImage'
import ProfileLockBanner from '../components/ProfileLockBanner'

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
  const [staffRecord, setStaffRecord] = useState(null)
  const [digitalFiles, setDigitalFiles] = useState([])
  const [requests, setRequests] = useState([])
  const [requestsError, setRequestsError] = useState('')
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

        // Tải đồng thời thông tin hồ sơ, bản ghi tổng hợp, tệp số hóa và danh sách yêu cầu gần nhất
        const [empData, reqsData, recordRes, filesRes] = await Promise.allSettled([
          getEmployee(empId, token, controller.signal),
          getProfileUpdateRequests(empId, token, controller.signal),
          getStaffRecord(empId, token, controller.signal),
          getDigitalFiles(empId, token, controller.signal),
        ])

        if (!active) return

        if (empData.status === 'rejected') throw empData.reason
        setProfile(empData.value)
        setRequests(reqsData.status === 'fulfilled' ? reqsData.value.slice(0, 3) : []) // Lấy 3 yêu cầu mới nhất
        setRequestsError(reqsData.status === 'rejected' ? reqsData.reason?.message || 'Lỗi máy chủ' : '')
        if (recordRes.status === 'fulfilled') {
          setStaffRecord(recordRes.value)
        }
        if (filesRes.status === 'fulfilled') {
          setDigitalFiles(filesRes.value)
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
  const canDirectEdit = status === 'DRAFT' || status === 'REJECTED' || Boolean(profile?.isEditWindowActive)
  const portraitUrl = profile?.employeeId ? `/api/employees/${profile.employeeId}/portrait` : null
  const coreSections = profileSections.filter(
    (sec) => sec.id !== 'ly-lich-vien-chuc' && sec.id !== 'bo-sung-ly-lich',
  )

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-gray-800 antialiased">
      <EnterpriseHeader
        title="Hồ Sơ Cá Nhân &amp; Sơ Yếu Lý Lịch"
        subtitle={`Cán bộ: ${profile?.birthName || user?.fullName || 'Đồng chí cán bộ'} (@${user?.username || 'cbvc'}) • Mẫu 2C-BNV/2008`}
        actions={
          <>
            <Link
              to="/employee/ho-so-ca-nhan/ly-lich-vien-chuc"
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <FileText className="h-3.5 w-3.5 text-gray-600" />
              Xem Mẫu 2C
            </Link>
            <Link
              to={canDirectEdit ? '/employee/ho-so-ca-nhan/thong-tin' : '/employee/ho-so-ca-nhan/bo-sung-ly-lich'}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-800"
            >
              <UserCheck className="h-3.5 w-3.5" />
              {canDirectEdit ? 'Cập nhật hồ sơ' : 'Gửi bổ sung lý lịch'}
            </Link>
          </>
        }
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-2.5 space-y-2.5">
        {error ? (
          <div className="border border-rose-300 border-l-4 border-l-rose-700 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full rounded-sm" />
            <Skeleton className="h-10 w-full rounded-sm" />
          </div>
        ) : (
          <div className="space-y-3">
            {status === 'REJECTED' ? <ProfileLockBanner isRejected rejectReason={profile?.rejectReason} /> : null}

            {/* Hàng thông tin tóm tắt & mức độ hoàn thiện (không đóng khung card) */}
            <div className="flex flex-col justify-between gap-3 border-b border-gray-200 pb-3 lg:flex-row lg:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-8 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-gray-300 bg-gray-100">
                  <PortraitImage
                    src={portraitUrl}
                    alt="Ảnh chân dung"
                    className="h-full w-full object-cover"
                    fallback={<User className="h-4 w-4 text-gray-400" />}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-gray-900">
                      {profile?.birthName || 'Chưa thiết lập họ tên'}
                    </h2>
                    <span
                      className={`inline-block rounded-sm border px-1.5 py-0 text-[11px] font-medium leading-4 ${
                        status === 'APPROVED'
                          ? 'border-gray-800 bg-gray-800 text-white'
                          : status === 'PENDING'
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : status === 'REJECTED'
                          ? 'border-rose-300 bg-rose-50 text-rose-700'
                          : 'border-gray-300 bg-gray-100 text-gray-700'
                      }`}
                    >
                      {status === 'APPROVED'
                        ? 'Đã phê duyệt'
                        : status === 'PENDING'
                        ? 'Đang thẩm tra'
                        : status === 'REJECTED'
                        ? 'Bị trả lại'
                        : 'Bản nháp'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-gray-600">
                    Mã CB: <span className="font-mono text-gray-800">{profile?.employeeCode || user?.username || '---'}</span>
                    {' • '}
                    Chức vụ: <span className="font-medium text-gray-800">{profile?.currentPosition || 'Chưa cập nhật'}</span>
                    {profile?.recruitmentAgency ? ` • ${profile.recruitmentAgency}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start text-xs lg:items-end">
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">
                    Hoàn thiện hồ sơ: <strong className="text-blue-700 tabular-nums">{completeness.percentage}%</strong>
                  </span>
                  <div className="h-1 w-24 bg-gray-200">
                    <div
                      className="h-full bg-blue-700"
                      style={{ width: `${completeness.percentage}%` }}
                    />
                  </div>
                </div>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  {completeness.missing.length > 0
                    ? `Cần bổ sung: ${completeness.missing.slice(0, 2).join(', ')}...`
                    : 'Đã điền đầy đủ thông tin cốt lõi'}
                </p>
              </div>
            </div>

            {/* Thanh thống kê inline */}
            <StatsBar
              items={[
                { label: 'Thâm niên công tác', value: calculateTenure(profile?.recruitmentDate), boldValue: true },
                { label: 'Trình độ chuyên môn', value: profile?.highestQualification || 'Chưa cập nhật' },
                { label: 'Loại cán bộ', value: staffCategoryLabel(profile?.staffCategory) },
                { label: 'Ngạch', value: profile?.civilServiceRank || 'Chưa xếp ngạch' },
                { label: 'Ngày vào Đảng', value: formatDate(profile?.partyJoinDate) },
              ]}
            />

            {/* Bảng kiểm tra hồ sơ chuẩn Mẫu 2C & Nhắc việc */}
            {(() => {
              const trainingsCount = staffRecord?.trainings?.length || 0
              const langsCount = staffRecord?.foreignLanguages?.length || 0
              const workCount = staffRecord?.workHistories?.length || 0
              const filesCount = digitalFiles.length
              const isUnlocked = Boolean(profile?.isEditWindowActive)
              const remainingText = profile?.remainingDays > 0
                ? `Còn ${profile.remainingDays} ngày`
                : `Còn ${profile?.remainingHours || 0} giờ`

              const checks = [
                {
                  key: 'required',
                  title: 'Trường thông tin bắt buộc (Mẫu 2C)',
                  ok: completeness.missing.length === 0,
                  statusText: completeness.missing.length === 0 ? 'Đầy đủ' : `Thiếu ${completeness.missing.length} mục`,
                  detail: completeness.missing.length === 0
                    ? 'Đã nhập đủ các trường thông tin định danh cốt lõi.'
                    : `Còn thiếu: ${completeness.missing.slice(0, 3).join(', ')}${completeness.missing.length > 3 ? '...' : ''}`,
                  to: completeness.missing.length === 0 || canDirectEdit
                    ? '/employee/ho-so-ca-nhan/thong-tin'
                    : '/employee/ho-so-ca-nhan/bo-sung-ly-lich',
                  actionLabel: completeness.missing.length === 0
                    ? 'Xem lại'
                    : canDirectEdit
                    ? 'Cập nhật ngay'
                    : 'Gửi bổ sung',
                },
                {
                  key: 'scan',
                  title: 'Minh chứng văn bằng số hóa',
                  ok: (trainingsCount === 0 && langsCount === 0) || filesCount > 0,
                  statusText: filesCount > 0 ? `Đã có ${filesCount} tệp` : (trainingsCount > 0 || langsCount > 0 ? 'Thiếu bản scan' : 'Chưa phát sinh'),
                  detail: (trainingsCount > 0 || langsCount > 0) && filesCount === 0
                    ? `Đã khai ${trainingsCount} quá trình đào tạo và ${langsCount} ngoại ngữ nhưng chưa tải tệp minh chứng.`
                    : filesCount > 0
                    ? 'Đã đính kèm tệp minh chứng trong Hồ sơ số hóa.'
                    : 'Chưa có văn bằng/chứng chỉ cần đính kèm bản scan.',
                  to: canDirectEdit || filesCount > 0 ? '/employee/ho-so-ca-nhan/ho-so-so-hoa' : '/employee/ho-so-ca-nhan/bo-sung-ly-lich',
                  actionLabel: filesCount > 0 ? 'Xem tệp' : canDirectEdit ? 'Tải minh chứng' : 'Gửi bổ sung',
                },
                {
                  key: 'work',
                  title: 'Quá trình công tác trước đây & hiện tại',
                  ok: workCount > 0,
                  statusText: workCount > 0 ? `${workCount} mốc` : 'Chưa khai báo',
                  detail: workCount > 0
                    ? 'Đã có dữ liệu quá trình công tác trên Mẫu 2C.'
                    : 'Cần bổ sung ít nhất 1 mốc quá trình công tác theo quy định.',
                  to: workCount > 0 || canDirectEdit ? '/employee/ho-so-ca-nhan/qua-trinh-cong-tac' : '/employee/ho-so-ca-nhan/bo-sung-ly-lich',
                  actionLabel: workCount > 0 ? 'Xem chi tiết' : canDirectEdit ? 'Thêm mốc công tác' : 'Gửi bổ sung',
                },
                {
                  key: 'portal',
                  title: 'Cổng tự chỉnh sửa hồ sơ',
                  ok: true,
                  highlight: isUnlocked,
                  statusText: isUnlocked ? `Đang mở (${remainingText})` : 'Đang khóa chuẩn',
                  detail: isUnlocked
                    ? (profile?.editUnlockReason ? `Lý do: ${profile.editUnlockReason}` : 'Trưởng đơn vị đang mở cổng cho phép tự chỉnh sửa.')
                    : 'Khi có biến động mới, sử dụng chức năng Yêu cầu bổ sung lý lịch.',
                  to: isUnlocked ? '/employee/ho-so-ca-nhan/thong-tin?edit=true' : '/employee/ho-so-ca-nhan/bo-sung-ly-lich',
                  actionLabel: isUnlocked ? 'Vào chỉnh sửa' : 'Gửi bổ sung',
                },
              ]

              return (
                <div className={TABLE_CLASSES.wrapper}>
                  <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-3 py-2">
                    <h3 className="text-[13px] font-semibold text-gray-900">
                      Kiểm tra tính hợp lệ hồ sơ & Nhắc việc
                    </h3>
                    <div className="flex items-center gap-3 text-xs">
                      <Link to="/employee/ho-so-ca-nhan/luong-thi-dua" className="font-medium text-blue-700 hover:underline">
                        Lương & Thi đua →
                      </Link>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className={TABLE_CLASSES.table}>
                      <thead>
                        <tr className={TABLE_CLASSES.theadRow}>
                          <th className={TABLE_CLASSES.th}>Hạng mục kiểm tra</th>
                          <th className={`${TABLE_CLASSES.th} w-40`}>Tình trạng</th>
                          <th className={TABLE_CLASSES.th}>Chi tiết nhắc việc</th>
                          <th className={`${TABLE_CLASSES.thLast} w-36 text-right`}>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className={TABLE_CLASSES.tbody}>
                        {checks.map((item) => (
                          <tr key={item.key} className={TABLE_CLASSES.tr}>
                            <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>{item.title}</td>
                            <td className={TABLE_CLASSES.td}>
                              <span
                                className={`inline-block rounded-sm border px-1.5 py-0 text-[11px] font-medium leading-5 ${
                                  item.highlight
                                    ? 'border-blue-300 bg-blue-50 text-blue-800'
                                    : item.ok
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                    : 'border-amber-300 bg-amber-50 text-amber-800'
                                }`}
                              >
                                {item.statusText}
                              </span>
                            </td>
                            <td className={`${TABLE_CLASSES.td} text-xs text-gray-600`}>{item.detail}</td>
                            <td className={`${TABLE_CLASSES.tdLast} text-right`}>
                              <Link to={item.to} className="text-xs font-medium text-blue-700 hover:underline">
                                {item.actionLabel}
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })()}

            {/* Bảng tóm tắt dữ liệu các thành phần hồ sơ Mẫu 2C */}
            <div className={TABLE_CLASSES.wrapper}>
              <div className="border-b border-gray-200 bg-gray-50 px-3 py-2">
                <h3 className="text-[13px] font-semibold text-gray-900">
                  Tóm tắt dữ liệu thành phần hồ sơ ({coreSections.length} mục)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className={TABLE_CLASSES.table}>
                  <thead>
                    <tr className={TABLE_CLASSES.theadRow}>
                      <th className={`${TABLE_CLASSES.th} w-12 text-center`}>STT</th>
                      <th className={TABLE_CLASSES.th}>Thành phần hồ sơ</th>
                      <th className={TABLE_CLASSES.th}>Dữ liệu hiện có</th>
                      <th className={`${TABLE_CLASSES.thLast} w-36 text-right`}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className={TABLE_CLASSES.tbody}>
                    {coreSections.map((section, idx) => {
                      const summaryBySection = {
                        'thong-tin': `Hoàn thiện ${completeness.percentage}%${completeness.missing.length > 0 ? ` (thiếu ${completeness.missing.length} mục)` : ''}`,
                        'quan-he-gia-dinh': `${staffRecord?.familyRelations?.length || 0} người thân đã khai`,
                        'qua-trinh-dao-tao': `${staffRecord?.trainings?.length || 0} văn bằng / khóa bồi dưỡng`,
                        'qua-trinh-cong-tac': `${staffRecord?.workHistories?.length || 0} mốc quá trình công tác`,
                        'ngoai-ngu': `${staffRecord?.foreignLanguages?.length || 0} chứng chỉ ngoại ngữ`,
                        'lich-su-chuc-vu': `${staffRecord?.positionHistories?.length || 0} quyết định chức vụ`,
                        'ho-so-so-hoa': `${digitalFiles.length} tệp minh chứng số hóa`,
                      }
                      return (
                        <tr key={section.id} className={TABLE_CLASSES.tr}>
                          <td className={`${TABLE_CLASSES.td} text-center text-xs text-gray-500 tabular-nums`}>
                            {idx + 1}
                          </td>
                          <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>
                            <Link to={section.path} className="hover:text-blue-700 hover:underline">
                              {section.title}
                            </Link>
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-xs text-gray-600`}>
                            {summaryBySection[section.id] || '—'}
                          </td>
                          <td className={`${TABLE_CLASSES.tdLast} text-right`}>
                            <Link
                              to={section.path}
                              className="text-xs font-medium text-blue-700 hover:underline"
                            >
                              {canDirectEdit ? 'Xem / Cập nhật' : 'Xem chi tiết'}
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bảng Yêu cầu bổ sung lý lịch gần đây (gọn, không để khung trống lớn) */}
            <div className={TABLE_CLASSES.wrapper}>
              <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-3 py-2">
                <h3 className="text-[13px] font-semibold text-gray-900">
                  Yêu cầu bổ sung lý lịch gần đây
                </h3>
                <Link
                  to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  + Gửi yêu cầu mới
                </Link>
              </div>

              {requestsError ? (
                <LoadError what="yêu cầu bổ sung lý lịch" message={requestsError} />
              ) : requests.length === 0 ? (
                <div className="px-3 py-2.5 text-xs text-gray-500">
                  Chưa có yêu cầu bổ sung lý lịch nào.{' '}
                  <Link
                    to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
                    className="ml-1 font-medium text-blue-700 hover:underline"
                  >
                    Gửi ngay
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className={TABLE_CLASSES.th}>Nội dung yêu cầu</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Ngày gửi</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Trạng thái</th>
                        <th className={TABLE_CLASSES.thLast}>Ý kiến nhân sự</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {requests.map((req) => (
                        <tr key={req.id} className={TABLE_CLASSES.tr}>
                          <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>
                            <Link to="/employee/ho-so-ca-nhan/bo-sung-ly-lich" className="hover:text-blue-700 hover:underline">
                              {req.title}
                            </Link>
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-center text-xs text-gray-500 tabular-nums`}>
                            {formatDate(req.submittedAt || req.createdAt)}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-center`}>
                            <span
                              className={`inline-block rounded-sm px-1.5 py-0 text-[11px] font-medium border leading-5 ${
                                req.rawStatus === 'APPROVED'
                                  ? 'bg-gray-800 text-white border-gray-800'
                                  : req.rawStatus === 'REJECTED'
                                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                                    : 'bg-amber-50 text-amber-800 border-amber-300'
                              }`}
                            >
                              {req.status}
                            </span>
                          </td>
                          <td className={`${TABLE_CLASSES.tdLast} text-xs text-gray-600`}>
                            {req.reviewerNote || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
