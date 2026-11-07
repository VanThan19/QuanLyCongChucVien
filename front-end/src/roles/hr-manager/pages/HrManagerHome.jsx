import { useState, useEffect, useMemo, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Building2, Users, Award, FileSpreadsheet, ShieldAlert, CheckCircle2,
  AlertTriangle, ArrowRightLeft, Search, Filter, Eye, RefreshCw,
  ChevronLeft, ChevronRight, GraduationCap, Check, X, FileText,
  TrendingUp, BarChart3, AlertCircle, Clock, Calendar, Briefcase, Sparkles,
  Shield, Mail, Phone, ExternalLink, UserCheck, Layers, ChevronDown, Download
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import PageHeader from '@/shared/components/PageHeader'
import StaffRecordModal from '@/roles/unit-manager/components/StaffRecordModal'
import TransferEmployeeModal from '../components/TransferEmployeeModal'
import RetiringSoonModal from '../components/RetiringSoonModal'
import {
  fetchHrDashboardStats,
  fetchHrAllUnitsEvaluations,
  approveUnitEvaluation,
  approveAllUnitsEvaluation,
  fetchEmployees,
  fetchUnits,
  fetchProfileRequests,
  reviewProfileRequest,
} from '../api/hrManagerApi'

// Avatar viết tắt
const getInitials = (fullName = '') => {
  if (!fullName) return 'CB'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function HrManagerHome() {
  const { token, user } = useAuth()
  const location = useLocation()

  // Tabs: OVERVIEW, EMPLOYEES, EVALUATIONS, REQUESTS
  const [activeTab, setActiveTab] = useState('OVERVIEW')

  useEffect(() => {
    const hash = location.hash
    if (hash === '#employees') setActiveTab('EMPLOYEES')
    else if (hash === '#evaluations') setActiveTab('EVALUATIONS')
    else if (hash === '#requests') setActiveTab('REQUESTS')
    else if (hash === '#overview' || !hash) setActiveTab('OVERVIEW')
  }, [location.hash])

  // Modal cán bộ cận nghỉ hưu
  const [retiringModalOpen, setRetiringModalOpen] = useState(false)

  // Toast
  const [toastMessage, setToastMessage] = useState(null)
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage({ message, type })
    setTimeout(() => setToastMessage(null), 3500)
  }, [])

  // ================= TAB 1: OVERVIEW =================
  const [dashboardStats, setDashboardStats] = useState(null)
  const [loadingStats, setLoadingStats] = useState(true)

  const loadDashboardStats = useCallback(async () => {
    try {
      setLoadingStats(true)
      const data = await fetchHrDashboardStats(token)
      setDashboardStats(data)
    } catch (err) {
      console.error('Lỗi tải dữ liệu dashboard:', err)
      showToast('Không thể tải dữ liệu tổng quan TCCB', 'error')
    } finally {
      setLoadingStats(false)
    }
  }, [token, showToast])

  useEffect(() => {
    loadDashboardStats()
  }, [loadDashboardStats])

  // ================= TAB 2: CÁN BỘ TOÀN TRƯỜNG & ĐIỀU CHUYỂN =================
  const [employees, setEmployees] = useState([])
  const [units, setUnits] = useState([])
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('')
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(12)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [loadingEmployees, setLoadingEmployees] = useState(false)

  // Modals
  const [viewRecordEmployeeId, setViewRecordEmployeeId] = useState(null)
  const [transferringEmployee, setTransferringEmployee] = useState(null)

  useEffect(() => {
    fetchUnits(token)
      .then((res) => setUnits(Array.isArray(res) ? res : []))
      .catch((err) => console.error('Lỗi tải danh mục đơn vị:', err))
  }, [token])

  const loadEmployees = useCallback(async () => {
    try {
      setLoadingEmployees(true)
      const res = await fetchEmployees(
        {
          keyword,
          unitId: selectedUnitFilter,
          page,
          size,
        },
        token
      )
      setEmployees(res.content || [])
      setTotalPages(res.totalPages || 1)
      setTotalElements(res.totalElements || 0)
    } catch (err) {
      console.error('Lỗi tải danh sách cán bộ:', err)
      showToast('Lỗi khi tải danh bạ cán bộ', 'error')
    } finally {
      setLoadingEmployees(false)
    }
  }, [keyword, selectedUnitFilter, page, size, token, showToast])

  useEffect(() => {
    if (activeTab === 'EMPLOYEES') {
      loadEmployees()
    }
  }, [activeTab, loadEmployees])

  // ================= TAB 3: HỘI ĐỒNG THI ĐUA CẤP TRƯỜNG =================
  const [evaluationData, setEvaluationData] = useState(null)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [loadingEvaluations, setLoadingEvaluations] = useState(false)
  const [approvingUnitId, setApprovingUnitId] = useState(null)
  const [approvingAll, setApprovingAll] = useState(false)

  const loadEvaluations = useCallback(async () => {
    try {
      setLoadingEvaluations(true)
      const data = await fetchHrAllUnitsEvaluations(selectedYear, token)
      setEvaluationData(data)
    } catch (err) {
      console.error('Lỗi tải bảng tổng hợp thi đua:', err)
      showToast('Không thể tải tổng hợp thi đua toàn trường', 'error')
    } finally {
      setLoadingEvaluations(false)
    }
  }, [selectedYear, token, showToast])

  useEffect(() => {
    if (activeTab === 'EVALUATIONS') {
      loadEvaluations()
    }
  }, [activeTab, loadEvaluations])

  const handleApproveUnit = async (unitId) => {
    try {
      setApprovingUnitId(unitId)
      await approveUnitEvaluation(unitId, selectedYear, token)
      showToast('Đã phê duyệt Cấp Trường cho đơn vị thành công!')
      loadEvaluations()
    } catch (err) {
      showToast(err?.message || 'Có lỗi khi phê duyệt đơn vị', 'error')
    } finally {
      setApprovingUnitId(null)
    }
  }

  const handleApproveAll = async () => {
    if (!window.confirm('Xác nhận phê duyệt kết quả thi đua Cấp Trường cho TẤT CẢ các đơn vị hợp lệ (không vi phạm trần 20%)?')) {
      return
    }
    try {
      setApprovingAll(true)
      await approveAllUnitsEvaluation(selectedYear, token)
      showToast('Đã phê duyệt Cấp Trường đồng loạt thành công!')
      loadEvaluations()
    } catch (err) {
      showToast(err?.message || 'Có lỗi khi phê duyệt toàn thể', 'error')
    } finally {
      setApprovingAll(false)
    }
  }

  // ================= TAB 4: THẨM ĐỊNH YÊU CẦU BỔ SUNG LÝ LỊCH =================
  const [requests, setRequests] = useState([])
  const [requestStatusFilter, setRequestStatusFilter] = useState('ALL')
  const [loadingRequests, setLoadingRequests] = useState(false)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [reviewAction, setReviewAction] = useState('APPROVED')
  const [reviewNote, setReviewNote] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const loadRequests = useCallback(async () => {
    try {
      setLoadingRequests(true)
      const data = await fetchProfileRequests({ status: requestStatusFilter }, token)
      setRequests(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Lỗi tải danh sách yêu cầu lý lịch:', err)
      showToast('Không thể tải yêu cầu bổ sung lý lịch', 'error')
    } finally {
      setLoadingRequests(false)
    }
  }, [requestStatusFilter, token, showToast])

  useEffect(() => {
    if (activeTab === 'REQUESTS') {
      loadRequests()
    }
  }, [activeTab, loadRequests])

  const handleOpenReview = (req, action) => {
    setSelectedRequest(req)
    setReviewAction(action)
    setReviewNote(action === 'APPROVED' ? 'Đã thẩm tra minh chứng hợp lệ, duyệt cập nhật hồ sơ.' : '')
    setReviewModalOpen(true)
  }

  const handleConfirmReview = async () => {
    if (!selectedRequest) return
    try {
      setSubmittingReview(true)
      await reviewProfileRequest(
        selectedRequest.requestId,
        {
          action: reviewAction,
          reviewNote: reviewNote.trim(),
        },
        token
      )
      showToast(`Đã ${reviewAction === 'APPROVED' ? 'phê duyệt' : 'từ chối'} yêu cầu thành công`)
      setReviewModalOpen(false)
      loadRequests()
    } catch (err) {
      showToast(err?.message || 'Có lỗi khi thẩm định yêu cầu', 'error')
    } finally {
      setSubmittingReview(false)
    }
  }

  // Chuyển sang Tab Cán Bộ và lọc theo Đơn vị đã chọn
  const handleFilterByUnit = (unitId) => {
    setSelectedUnitFilter(String(unitId))
    setPage(0)
    setActiveTab('EMPLOYEES')
  }

  // 1. Xuất file Excel Danh bạ Cán bộ
  const handleExportStaffList = () => {
    if (!employees || employees.length === 0) {
      showToast('Không có dữ liệu cán bộ để xuất', 'error')
      return
    }
    const headers = [
      'STT',
      'Mã Cán Bộ',
      'Họ và Tên',
      'Giới Tính',
      'Ngày Sinh',
      'Đơn Vị Công Tác',
      'Chức Vụ Hiện Tại',
      'Ngạch Công Chức',
      'Học Vị Cao Nhất',
      'Số CCCD',
      'Trạng Thái Hồ Sơ'
    ]
    const rows = employees.map((emp, idx) => [
      idx + 1,
      emp.employeeCode || '',
      `"${emp.birthName || ''}"`,
      emp.gender || 'Nam',
      emp.dateOfBirth || '',
      `"${emp.unitName || 'Chưa gán đơn vị'}"`,
      `"${emp.currentPosition || 'Cán bộ'}"`,
      `"${emp.civilServiceRank || ''}"`,
      `"${emp.highestQualification || ''}"`,
      `'${emp.identityNumber || ''}'`,
      emp.profileStatus === 'APPROVED' ? 'Đã chuẩn hóa' : 'Đang cập nhật'
    ])
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Danh_Sach_Can_Bo_Toan_Truong_${new Date().getFullYear()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast('Đã xuất danh bạ cán bộ toàn trường (Excel) thành công!')
  }

  // 2. Xuất file Excel Báo cáo Tổng hợp Thi đua 10 Đơn vị Cấp Trường
  const handleExportEvaluationReport = () => {
    if (!evaluationData?.units || evaluationData.units.length === 0) {
      showToast('Không có dữ liệu thi đua để xuất', 'error')
      return
    }
    const headers = [
      'STT',
      'Mã ĐV',
      'Tên Đơn Vị Trực Thuộc',
      'Tổng Số Cán Bộ',
      'Đã Hoàn Thành Đánh Giá',
      'HTXSNV (Số lượng)',
      'Tỷ lệ HTXSNV (%)',
      'HTTNV',
      'HTNV',
      'KHTNV',
      'Kiểm Soát Trần (Max 20%)',
      'Trạng Thái Phê Duyệt Cấp Trường'
    ]
    const rows = evaluationData.units.map((u, idx) => [
      idx + 1,
      u.unitCode || '',
      `"${u.unitName || ''}"`,
      u.totalEmployees,
      u.evaluatedCount,
      u.excellentCount,
      `${u.excellentRatio}%`,
      u.goodCount,
      u.satisfactoryCount,
      u.unsatisfactoryCount,
      u.violatingCap ? 'VƯỢT TRẦN (> 20%)' : 'HỢP LỆ (<= 20%)',
      u.approvedByHr ? 'ĐÃ PHÊ DUYỆT CẤP TRƯỜNG' : 'CHỜ DUYỆT'
    ])
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Bao_Cao_Thi_Dua_10_Don_Vi_Nam_${selectedYear}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast(`Đã xuất báo cáo thi đua 10 đơn vị năm ${selectedYear} (Excel) thành công!`)
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16 font-sans text-slate-800 antialiased">
      {/* 1. TOP SYSTEM NAVBAR WITH BREADCRUMB & LOGOUT */}
      <PageHeader
        items={[
          { label: 'Trang chủ', to: '/', icon: 'home' },
          { label: 'Phòng Tổ chức Cán bộ', icon: 'profile', current: true },
        ]}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg animate-in slide-in-from-top-3 duration-200">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-rose-500" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          )}
          <span className="text-sm font-medium text-slate-700">{toastMessage.message}</span>
        </div>
      )}

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 space-y-6">

        {/* ==================== 2. KHỐI THÔNG TIN PHÒNG TCCB & TRƯỞNG PHÒNG ==================== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card Đơn Vị Quản Lý Cấp Trường (2 Cột) */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-100">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Phòng Tổ Chức Cán Bộ (TCCB)</span>
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs font-medium text-indigo-600 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" /> Thẩm quyền Quản trị Toàn trường
                </span>
              </div>

              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                Quản Trị Nhân Sự Cấp Trường & Hội Đồng Thi Đua
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-relaxed">
                Quản lý vĩ mô 1.000+ cán bộ viên chức, điều động nhân sự liên đơn vị và Hội đồng Thẩm định kết quả Thi đua Cấp Trường theo Nghị định 90/2020/NĐ-CP.
              </p>
            </div>

            {/* Nút hành động nhanh */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setActiveTab('EMPLOYEES')}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition"
              >
                <ArrowRightLeft className="h-4 w-4" />
                <span>Điều Chuyển Cán Bộ</span>
              </button>

              <button
                onClick={() => setActiveTab('EVALUATIONS')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <Award className="h-4 w-4 text-amber-600" />
                <span>Hội Đồng Thi Đua</span>
              </button>

              <button
                onClick={handleExportStaffList}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <Download className="h-4 w-4 text-emerald-600" />
                <span>Xuất Danh Bạ (Excel)</span>
              </button>

              <button
                onClick={() => setRetiringModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-amber-800 hover:bg-amber-100 transition"
              >
                <Calendar className="h-4 w-4 text-amber-600" />
                <span>Quy Hoạch Nghỉ Hưu</span>
                {dashboardStats?.totalRetiringSoon > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-600 text-white">
                    {dashboardStats.totalRetiringSoon}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Card Thông Tin Trưởng Phòng TCCB (1 Cột) */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Trưởng Phòng TCCB</span>
                <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                  <Shield className="h-3 w-3" /> Cấp Toàn Trường
                </span>
              </div>

              <div className="flex items-center gap-3.5 mt-4">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-800 flex items-center justify-center font-bold text-base text-white shadow-xs">
                  {getInitials(user?.fullName || 'Trưởng Phòng TCCB')}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                    {user?.fullName || 'PGS.TS Trần Văn Hùng'}
                  </h3>
                  <p className="text-xs text-blue-700 font-semibold mt-0.5">Tài khoản: {user?.username || 'hrmanager'}</p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{user?.email || 'tccb@ctu.edu.vn'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{user?.phone || '0292.3832.663 (Nội bộ TCCB)'}</span>
                </div>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-slate-400 italic">
              * Thẩm quyền phê duyệt điều chuyển, thi đua khen thưởng và bổ sung lý lịch cán bộ toàn trường.
            </p>
          </div>
        </div>

        {/* ==================== 3. 4 THẺ METRICS VĨ MÔ ==================== */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Stat 1: Tổng cán bộ */}
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Cán Bộ Toàn Trường</p>
              <p className="text-xl font-bold text-slate-900">
                {dashboardStats?.totalEmployees || 1001}{' '}
                <span className="text-xs font-normal text-slate-400">cán bộ</span>
              </p>
            </div>
          </div>

          {/* Stat 2: Tiến sĩ & Thạc sĩ */}
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-purple-50 text-purple-700 border border-purple-100">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Trình Độ Sau ĐH</p>
              <p className="text-xl font-bold text-slate-900">
                {dashboardStats ? Math.round(dashboardStats.doctorPercentage + dashboardStats.masterPercentage) : 75}%{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({dashboardStats?.totalDoctors || 0} TS / {dashboardStats?.totalMasters || 0} ThS)
                </span>
              </p>
            </div>
          </div>

          {/* Stat 3: Đảng viên */}
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Đảng Viên Đảng CSVN</p>
              <p className="text-xl font-bold text-slate-900">
                {dashboardStats?.partyMemberPercentage || 65}%{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({dashboardStats?.totalPartyMembers || 0} đ/c)
                </span>
              </p>
            </div>
          </div>

          {/* Stat 4: Yêu cầu chờ duyệt */}
          <div
            onClick={() => setActiveTab('REQUESTS')}
            className="flex items-center gap-3.5 p-4 rounded-xl bg-rose-50/50 border border-rose-200/80 shadow-xs cursor-pointer hover:bg-rose-100/50 transition group"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-rose-100 text-rose-700 border border-rose-200">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-rose-800">Yêu Cầu Chờ Duyệt</p>
              <p className="text-xl font-black text-rose-700 flex items-center gap-1.5">
                {dashboardStats?.pendingProfileRequests || 0}
                <span className="text-xs font-medium text-rose-600 group-hover:underline">xem ngay →</span>
              </p>
            </div>
          </div>
        </div>

        {/* ==================== 4. NAVIGATION TABS ==================== */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-1">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveTab('OVERVIEW')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition ${
                activeTab === 'OVERVIEW'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Tổng Quan 10 Đơn Vị</span>
            </button>

            <button
              onClick={() => setActiveTab('EMPLOYEES')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition ${
                activeTab === 'EMPLOYEES'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Danh Bạ & Điều Chuyển</span>
            </button>

            <button
              onClick={() => setActiveTab('EVALUATIONS')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition relative ${
                activeTab === 'EVALUATIONS'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>Hội Đồng Thi Đua (NĐ 90)</span>
              {evaluationData?.totalViolatingUnits > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-bold animate-pulse">
                  {evaluationData.totalViolatingUnits}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('REQUESTS')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition relative ${
                activeTab === 'REQUESTS'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>Thẩm Định Lý Lịch</span>
              {dashboardStats?.pendingProfileRequests > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-bold">
                  {dashboardStats.pendingProfileRequests}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* =========================================================================
            TAB 1: TỔNG QUAN 10 ĐƠN VỊ TRỰC THUỘC
           ========================================================================= */}
        {activeTab === 'OVERVIEW' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">
                      Cơ Cấu Nhân Sự & Trình Độ 10 Đơn Vị Trực Thuộc
                    </h3>
                    <p className="text-xs text-slate-500">
                      Theo dõi số lượng cán bộ, tỷ lệ học vị Tiến sĩ/Thạc sĩ và Đảng viên từng khoa/phòng
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setRetiringModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs text-amber-800 hover:text-amber-900 font-semibold px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 transition"
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                    Kế hoạch Cán bộ Cận Nghỉ Hưu
                  </button>
                  <button
                    onClick={loadDashboardStats}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-blue-600 font-medium px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingStats ? 'animate-spin' : ''}`} />
                    Làm mới
                  </button>
                </div>
              </div>

              {loadingStats ? (
                <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                  <p className="text-sm">Đang tải dữ liệu 10 đơn vị...</p>
                </div>
              ) : !dashboardStats?.unitOverviews || dashboardStats.unitOverviews.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  Chưa có dữ liệu đơn vị trực thuộc.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/75 text-slate-600 font-semibold text-xs uppercase">
                        <th className="py-3 px-4">Mã ĐV</th>
                        <th className="py-3 px-4">Tên Đơn Vị Trực Thuộc</th>
                        <th className="py-3 px-4">Trưởng Đơn Vị</th>
                        <th className="py-3 px-4 text-center">Tổng Nhân Sự</th>
                        <th className="py-3 px-4 text-center">Tiến Sĩ (%)</th>
                        <th className="py-3 px-4 text-center">Thạc Sĩ (%)</th>
                        <th className="py-3 px-4 text-center">Đảng Viên (%)</th>
                        <th className="py-3 px-4 text-center">Nghỉ Hưu (≤3 năm)</th>
                        <th className="py-3 px-4 text-right">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dashboardStats.unitOverviews.map((u) => {
                        const pct = dashboardStats.totalEmployees > 0
                          ? Math.round((u.totalStaff / dashboardStats.totalEmployees) * 100)
                          : 0
                        return (
                          <tr key={u.unitId} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-4 font-mono font-semibold text-xs text-blue-700">
                              {u.unitCode}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-slate-800">
                              {u.unitName}
                            </td>
                            <td className="py-3.5 px-4 text-xs">
                              <div className="font-medium text-slate-700">{u.leaderName}</div>
                              <div className="text-slate-400 text-[11px] truncate max-w-[150px]">{u.leaderEmail}</div>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className="font-bold text-slate-800 text-sm">{u.totalStaff}</span>
                              <span className="text-xs text-slate-400 ml-1">người ({pct}%)</span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className="font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full text-xs border border-purple-200">
                                {u.doctorCount} TS ({u.doctorPercentage}%)
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className="font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full text-xs border border-blue-200">
                                {u.masterCount} ThS ({u.masterPercentage}%)
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className="font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-xs border border-amber-200">
                                {u.partyMemberCount} ({u.partyMemberPercentage}%)
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {u.retiringSoonCount > 0 ? (
                                <button
                                  onClick={() => setRetiringModalOpen(true)}
                                  title="Bấm để xem danh sách cán bộ cận nghỉ hưu"
                                  className="text-rose-600 hover:text-white hover:bg-rose-600 font-bold text-xs bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200 transition"
                                >
                                  {u.retiringSoonCount} cán bộ
                                </button>
                              ) : (
                                <span className="text-slate-400 text-xs">0</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={() => handleFilterByUnit(u.unitId)}
                                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-blue-700 hover:text-white bg-blue-50 hover:bg-blue-600 rounded-lg transition"
                              >
                                <span>Xem cán bộ</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: DANH BẠ CÁN BỘ & ĐIỀU CHUYỂN
           ========================================================================= */}
        {activeTab === 'EMPLOYEES' && (
          <div className="space-y-4">
            {/* Thanh tìm kiếm và lọc */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-slate-400" />
                  <select
                    value={selectedUnitFilter}
                    onChange={(e) => {
                      setSelectedUnitFilter(e.target.value)
                      setPage(0)
                    }}
                    className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                  >
                    <option value="">-- Toàn trường (Tất cả 10 đơn vị) --</option>
                    {units.map((u) => (
                      <option key={u.unitId} value={u.unitId}>
                        {u.unitName}
                      </option>
                    ))}
                  </select>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    setKeyword(searchInput)
                    setPage(0)
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Tìm tên, mã CB, CCCD..."
                      className="w-56 pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
                  >
                    Tìm kiếm
                  </button>
                </form>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-xs text-slate-500 font-medium">
                  Tổng cộng: <span className="font-bold text-slate-800">{totalElements}</span> cán bộ
                </div>
                <button
                  onClick={handleExportStaffList}
                  disabled={loadingEmployees || employees.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất Excel Danh Bạ</span>
                </button>
              </div>
            </div>

            {/* Bảng danh bạ */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              {loadingEmployees ? (
                <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-7 h-7 animate-spin text-blue-600" />
                  <p className="text-sm">Đang tải danh sách cán bộ...</p>
                </div>
              ) : employees.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  Không tìm thấy cán bộ nào phù hợp.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/75 text-slate-600 font-semibold text-xs uppercase">
                        <th className="py-3 px-4">Cán Bộ</th>
                        <th className="py-3 px-4">Mã CB / CCCD</th>
                        <th className="py-3 px-4">Đơn Vị Công Tác</th>
                        <th className="py-3 px-4">Chức Vụ / Ngạch</th>
                        <th className="py-3 px-4">Trình Độ</th>
                        <th className="py-3 px-4 text-center">Trạng Thái Hồ Sơ</th>
                        <th className="py-3 px-4 text-right">Thao Tác TCCB</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {employees.map((emp) => (
                        <tr key={emp.employeeId} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-semibold flex items-center justify-center text-xs shrink-0">
                                {emp.birthName ? getInitials(emp.birthName) : 'CB'}
                              </div>
                              <div>
                                <div className="font-bold text-slate-800 text-sm">{emp.birthName}</div>
                                <div className="text-xs text-slate-400">
                                  {emp.gender || 'Nam'} • {emp.dateOfBirth || '—'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs">
                            <div className="font-semibold text-slate-700">{emp.employeeCode}</div>
                            <div className="text-slate-400">{emp.identityNumber || '—'}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-medium text-slate-800 text-xs px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200">
                              {emp.unitName || 'Chưa gán đơn vị'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            <div className="font-semibold text-blue-700">{emp.currentPosition || 'Cán bộ'}</div>
                            <div className="text-slate-400">{emp.civilServiceRank || '—'}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            <span className="font-medium text-slate-700">
                              {emp.highestQualification || 'Đại học'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                emp.profileStatus === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {emp.profileStatus === 'APPROVED' ? 'Đã chuẩn hóa' : 'Đang cập nhật'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setViewRecordEmployeeId(emp.employeeId)}
                                title="Xem Lý lịch 2C-BNV"
                                className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition border border-transparent hover:border-blue-200"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setTransferringEmployee(emp)}
                                title="Điều chuyển cán bộ"
                                className="px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-600 hover:text-white rounded-lg border border-indigo-200 transition flex items-center gap-1"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                Điều chuyển
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Phân trang */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div>
                    Trang {page + 1} / {totalPages} (Tổng số {totalElements} cán bộ)
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      disabled={page >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: HỘI ĐỒNG THI ĐUA CẤP TRƯỜNG (NGHỊ ĐỊNH 90/2020)
           ========================================================================= */}
        {activeTab === 'EVALUATIONS' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl border border-amber-100">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    Hội Đồng Thi Đua Cấp Trường — Thẩm Định Kết Quả Đánh Giá
                  </h3>
                  <p className="text-xs text-slate-500">
                    Căn cứ Nghị định 90/2020/NĐ-CP: Tỷ lệ Hoàn thành xuất sắc nhiệm vụ (HTXSNV) không vượt quá 20% tổng số cán bộ.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <span>Năm:</span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none text-xs font-bold text-slate-700"
                  >
                    {[2026, 2025, 2024].map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleExportEvaluationReport}
                  disabled={loadingEvaluations || !evaluationData?.units?.length}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-50"
                >
                  <Download className="w-4 h-4 text-emerald-600" />
                  <span>Xuất Báo Cáo (Excel)</span>
                </button>

                <button
                  onClick={handleApproveAll}
                  disabled={approvingAll || loadingEvaluations}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-2 disabled:opacity-50"
                >
                  {approvingAll ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Phê duyệt tất cả đơn vị hợp lệ
                </button>
              </div>
            </div>

            {/* Banner Cảnh báo Trần 20% */}
            {evaluationData && (
              <div
                className={`p-4 rounded-2xl border flex items-start gap-4 ${
                  evaluationData.totalViolatingUnits > 0
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                {evaluationData.totalViolatingUnits > 0 ? (
                  <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div className="font-bold text-sm">
                    {evaluationData.totalViolatingUnits > 0
                      ? `CẢNH BÁO: Phát hiện ${evaluationData.totalViolatingUnits} đơn vị vượt trần 20% HTXSNV!`
                      : 'TUÂN THỦ: Tất cả các đơn vị đều tuân thủ trần 20% HTXSNV theo NĐ 90/2020.'}
                  </div>
                  <div className="text-xs leading-relaxed opacity-90">
                    {evaluationData.totalViolatingUnits > 0
                      ? 'Theo quy chế quản trị nhân sự, Trưởng phòng TCCB chỉ phê duyệt đối với các đơn vị không vi phạm trần 20%. Đơn vị vi phạm cần điều chỉnh lại tỷ lệ xếp loại trước khi nộp lại.'
                      : 'Toàn bộ 10 đơn vị đều đảm bảo tỷ lệ xếp loại xuất sắc trong phạm vi định mức cho phép. Có thể tiến hành ký quyết định phê duyệt cấp Trường.'}
                  </div>
                </div>
              </div>
            )}

            {/* Bảng tổng hợp thi đua */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              {loadingEvaluations ? (
                <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                  <p className="text-sm">Đang tải bảng tổng hợp thi đua 10 đơn vị...</p>
                </div>
              ) : !evaluationData ? (
                <div className="py-16 text-center text-slate-400">
                  Không có dữ liệu thi đua cho năm {selectedYear}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/75 text-slate-600 font-semibold text-xs uppercase">
                        <th className="py-3 px-4">Tên Đơn Vị</th>
                        <th className="py-3 px-4 text-center">Tổng CB</th>
                        <th className="py-3 px-4 text-center">Đã Đánh Giá</th>
                        <th className="py-3 px-4 text-center bg-blue-50/50">
                          HTXSNV (Max 20%)
                        </th>
                        <th className="py-3 px-4 text-center">HTTNV</th>
                        <th className="py-3 px-4 text-center">HTNV</th>
                        <th className="py-3 px-4 text-center">KHTNV</th>
                        <th className="py-3 px-4 text-center">Kiểm Soát Trần</th>
                        <th className="py-3 px-4 text-center">Trạng Thái Cấp Trường</th>
                        <th className="py-3 px-4 text-right">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {evaluationData.units?.map((u) => (
                        <tr
                          key={u.unitId}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            u.violatingCap ? 'bg-rose-50/30' : ''
                          }`}
                        >
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            <div>{u.unitName}</div>
                            <div className="text-xs font-mono text-slate-400">{u.unitCode}</div>
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                            {u.totalEmployees}
                          </td>
                          <td className="py-3.5 px-4 text-center text-slate-600">
                            {u.evaluatedCount}
                          </td>
                          <td className="py-3.5 px-4 text-center bg-blue-50/40">
                            <span
                              className={`font-bold px-2 py-0.5 rounded-full text-xs ${
                                u.violatingCap
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              {u.excellentCount} ({u.excellentRatio}%)
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center text-slate-600">
                            {u.goodCount}
                          </td>
                          <td className="py-3.5 px-4 text-center text-slate-600">
                            {u.satisfactoryCount}
                          </td>
                          <td className="py-3.5 px-4 text-center text-slate-600">
                            {u.unsatisfactoryCount}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {u.violatingCap ? (
                              <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-rose-100 text-rose-700 flex items-center justify-center gap-1 w-max mx-auto">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                VƯỢT TRẦN ({u.excellentRatio}% &gt; 20%)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-100 text-emerald-700 flex items-center justify-center gap-1 w-max mx-auto">
                                <Check className="w-3.5 h-3.5" />
                                HỢP LỆ (≤ 20%)
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                u.approvedByHr
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {u.approvedByHr ? 'ĐÃ PHÊ DUYỆT' : 'CHỜ DUYỆT'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => handleApproveUnit(u.unitId)}
                              disabled={u.approvedByHr || u.violatingCap || approvingUnitId === u.unitId}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                                u.approvedByHr
                                  ? 'text-slate-400 bg-slate-100 cursor-not-allowed'
                                  : u.violatingCap
                                  ? 'text-slate-400 bg-slate-100 cursor-not-allowed'
                                  : 'text-white bg-blue-600 hover:bg-blue-700 shadow-xs'
                              }`}
                            >
                              {approvingUnitId === u.unitId ? (
                                'Đang duyệt...'
                              ) : u.approvedByHr ? (
                                'Đã duyệt'
                              ) : (
                                'Duyệt Cấp Trường'
                              )}
                            </button>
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

        {/* =========================================================================
            TAB 4: THẨM ĐỊNH YÊU CẦU BỔ SUNG LÝ LỊCH TOÀN TRƯỜNG
           ========================================================================= */}
        {activeTab === 'REQUESTS' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-semibold text-slate-700">Lọc trạng thái:</span>
                <div className="flex gap-1">
                  {[
                    { key: 'ALL', label: 'Tất cả' },
                    { key: 'PENDING', label: 'Chờ duyệt' },
                    { key: 'APPROVED', label: 'Đã duyệt' },
                    { key: 'REJECTED', label: 'Đã từ chối' },
                  ].map((st) => (
                    <button
                      key={st.key}
                      onClick={() => setRequestStatusFilter(st.key)}
                      className={`px-3 py-1 rounded-xl text-xs font-medium transition ${
                        requestStatusFilter === st.key
                          ? 'bg-blue-600 text-white font-semibold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={loadRequests}
                className="p-2 text-slate-600 hover:text-blue-600 rounded-xl hover:bg-blue-50 transition"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              {loadingRequests ? (
                <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-7 h-7 animate-spin text-blue-600" />
                  <p className="text-sm">Đang tải danh sách yêu cầu lý lịch...</p>
                </div>
              ) : requests.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  Không có yêu cầu bổ sung lý lịch nào.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/75 text-slate-600 font-semibold text-xs uppercase">
                        <th className="py-3 px-4">Cán Bộ Gửi</th>
                        <th className="py-3 px-4">Đơn Vị</th>
                        <th className="py-3 px-4">Phần Mục Thay Đổi</th>
                        <th className="py-3 px-4">Lý Do / Căn Cứ</th>
                        <th className="py-3 px-4">Thời Gian</th>
                        <th className="py-3 px-4 text-center">Trạng Thái</th>
                        <th className="py-3 px-4 text-right">Thao Tác TCCB</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {requests.map((r) => (
                        <tr key={r.requestId} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            <div>{r.employeeName || `CB #${r.employeeId}`}</div>
                            <div className="text-xs text-slate-400 font-mono">
                              {r.employeeCode || `ID: ${r.employeeId}`}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                            {r.unitName || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            <span className="font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
                              {r.sectionName || 'Cập nhật lý lịch'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs truncate">
                            {r.requestReason || 'Bổ sung văn bằng / chứng chỉ mới'}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-400">
                            {r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                r.status === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : r.status === 'REJECTED'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {r.status === 'APPROVED'
                                ? 'Đã duyệt'
                                : r.status === 'REJECTED'
                                ? 'Từ chối'
                                : 'Chờ duyệt'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {r.status === 'PENDING' ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                onClick={() => handleOpenReview(r, 'APPROVED')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition flex items-center gap-1 shadow-xs"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Phê duyệt
                              </button>
                              <button
                                onClick={() => handleOpenReview(r, 'REJECTED')}
                                className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold transition border border-rose-200 flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" />
                                Từ chối
                              </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Đã giải quyết</span>
                            )}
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

      </div>

      {/* =========================================================================
          MODALS
         ========================================================================= */}
      {/* 1. Modal xem Sơ yếu lý lịch chuẩn 2C-BNV */}
      {viewRecordEmployeeId && (
        <StaffRecordModal
          isOpen={Boolean(viewRecordEmployeeId)}
          onClose={() => setViewRecordEmployeeId(null)}
          employeeId={viewRecordEmployeeId}
        />
      )}

      {/* 2. Modal điều chuyển cán bộ liên đơn vị */}
      {transferringEmployee && (
        <TransferEmployeeModal
          isOpen={Boolean(transferringEmployee)}
          onClose={() => setTransferringEmployee(null)}
          employee={transferringEmployee}
          units={units}
          token={token}
          onSuccess={(msg) => {
            showToast(msg)
            loadEmployees()
            loadDashboardStats()
          }}
        />
      )}

      {/* 3. Modal thẩm định phê duyệt / từ chối yêu cầu lý lịch */}
      {reviewModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden flex flex-col">
            <div
              className={`px-6 py-4 border-b text-white flex items-center justify-between ${
                reviewAction === 'APPROVED' ? 'bg-emerald-700' : 'bg-rose-700'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                {reviewAction === 'APPROVED' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
                {reviewAction === 'APPROVED' ? 'Phê duyệt cập nhật hồ sơ' : 'Từ chối cập nhật hồ sơ'}
              </h3>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="text-sm text-slate-600">
                Cán bộ:{' '}
                <span className="font-bold text-slate-800">
                  {selectedRequest.employeeName || `CB #${selectedRequest.employeeId}`}
                </span>{' '}
                — Phần mục:{' '}
                <span className="font-semibold text-blue-700">{selectedRequest.sectionName}</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Ý kiến thẩm định / Ghi chú của Trưởng phòng TCCB:
                </label>
                <textarea
                  rows={4}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Nhập ghi chú phản hồi cho cán bộ..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  disabled={submittingReview}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReview}
                  disabled={submittingReview}
                  className={`px-5 py-2 text-xs font-semibold text-white rounded-xl shadow-xs transition flex items-center gap-2 ${
                    reviewAction === 'APPROVED'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submittingReview ? (
                    'Đang xử lý...'
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Xác nhận {reviewAction === 'APPROVED' ? 'Phê duyệt' : 'Từ chối'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Modal Kế hoạch Cán bộ Cận Nghỉ hưu toàn trường */}
      <RetiringSoonModal
        isOpen={retiringModalOpen}
        onClose={() => setRetiringModalOpen(false)}
        token={token}
      />
    </div>
  )
}
