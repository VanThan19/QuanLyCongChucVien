import { useState, useEffect, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Building2, Users, Award, ShieldAlert, CheckCircle2,
  AlertTriangle, ArrowRightLeft, Search, Filter, Eye, RefreshCw,
  ChevronLeft, ChevronRight, Check, X, FileText,
  BarChart3, AlertCircle, Calendar,
  Shield, Download,
  MessageSquare, XCircle, Lock, Paperclip
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import RequestedChangePreview from '@/shared/components/RequestedChangePreview'
import LoadError from '@/shared/components/LoadError'
import { evaluationYears, currentYear } from '@/shared/data/evaluationYears'
import { staffCategoryLabel } from '@/shared/data/staffCategory'
import StaffRecordModal from '@/roles/unit-manager/components/StaffRecordModal'
import StaffFilesModal from '@/shared/components/StaffFilesModal'
import TransferEmployeeModal from '../components/TransferEmployeeModal'
import { formatDate } from '@/roles/employee/data/positionHistory'
import RetiringSoonModal from '../components/RetiringSoonModal'
import { exportStaffList } from '../utils/exportStaffList'
import LeaderRatingForm from '../components/LeaderRatingForm'
import { SeparateEmployeeModal, SeparatedListModal } from '../components/SeparationModals'
import {
  fetchHrDashboardStats,
  finalApproveUnit,
  finalApproveAll,
  finalRejectUnit,
  fetchHrAllUnitsEvaluations,
  approveUnitEvaluation,
  approveAllUnitsEvaluation,
  fetchHrUnitEvaluationDetail,
  saveHrUnitEvaluationNote,
  rejectUnitEvaluation,
  rateUnitLeader,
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

const LEADER_RATINGS = [
  { value: 'EXCELLENT', label: 'Hoàn thành xuất sắc nhiệm vụ' },
  { value: 'GOOD', label: 'Hoàn thành tốt nhiệm vụ' },
  { value: 'SATISFACTORY', label: 'Hoàn thành nhiệm vụ' },
  { value: 'UNSATISFACTORY', label: 'Không hoàn thành nhiệm vụ' },
]

// Ban Giám hiệu dùng chung màn hình này: xem toàn cơ quan, xếp loại trưởng đơn vị và phê duyệt kết quả
export default function HrManagerHome({ board = false }) {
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
  const [statsError, setStatsError] = useState('')

  const loadDashboardStats = useCallback(async () => {
    try {
      setLoadingStats(true)
      const data = await fetchHrDashboardStats(token)
      setDashboardStats(data)
      setStatsError('')
    } catch (err) {
      console.error('Lỗi tải dữ liệu dashboard:', err)
      setDashboardStats(null)
      setStatsError(err.message || 'Lỗi máy chủ')
      showToast('Không thể tải dữ liệu tổng quan TCCB', 'error')
    } finally {
      setLoadingStats(false)
    }
  }, [token, showToast])

  useEffect(() => {
    loadDashboardStats()
  }, [loadDashboardStats])

  // ================= TAB 2: CÁN BỘ TOÀN CƠ QUAN & ĐIỀU CHUYỂN =================
  const [employees, setEmployees] = useState([])
  const [units, setUnits] = useState([])
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('')
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(0)
  const size = 12
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [exportingStaff, setExportingStaff] = useState(false)
  const [employeesError, setEmployeesError] = useState('')

  // Modals
  const [filesStaff, setFilesStaff] = useState(null)
  const [leavingEmployee, setLeavingEmployee] = useState(null)
  const [showSeparated, setShowSeparated] = useState(false)
  const [viewRecordStaff, setViewRecordStaff] = useState(null)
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
      setEmployeesError('')
    } catch (err) {
      console.error('Lỗi tải danh sách cán bộ:', err)
      setEmployees([])
      setTotalPages(1)
      setTotalElements(0)
      setEmployeesError(err.message || 'Lỗi máy chủ')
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

  // ================= TAB 3: HỘI ĐỒNG THI ĐUA CẤP CƠ QUAN =================
  const [evaluationData, setEvaluationData] = useState(null)
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [loadingEvaluations, setLoadingEvaluations] = useState(false)
  const [evaluationsError, setEvaluationsError] = useState('')
  const [approvingUnitId, setApprovingUnitId] = useState(null)
  const [approvingAll, setApprovingAll] = useState(false)

  // Modal Xem chi tiết, Ghi chú & Trả về bảng thi đua 1 đơn vị
  const [evalDetailModalOpen, setEvalDetailModalOpen] = useState(false)
  const [evalDetailUnit, setEvalDetailUnit] = useState(null)
  const [evalDetailData, setEvalDetailData] = useState(null)
  const [loadingEvalDetail, setLoadingEvalDetail] = useState(false)
  const [hrEvalNoteInput, setHrEvalNoteInput] = useState('')
  const [savingEvalNote, setSavingEvalNote] = useState(false)
  const [rejectingUnit, setRejectingUnit] = useState(false)
  const [evalDetailFilter, setEvalDetailFilter] = useState('ALL')
  const [ratingLeaderId, setRatingLeaderId] = useState(null)

  const loadEvaluations = useCallback(async () => {
    try {
      setLoadingEvaluations(true)
      const data = await fetchHrAllUnitsEvaluations(selectedYear, token)
      setEvaluationData(data)
      setEvaluationsError('')
    } catch (err) {
      console.error('Lỗi tải bảng tổng hợp thi đua:', err)
      setEvaluationData(null)
      setEvaluationsError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoadingEvaluations(false)
    }
  }, [selectedYear, token])

  useEffect(() => {
    if (activeTab === 'EVALUATIONS') {
      loadEvaluations()
    }
  }, [activeTab, loadEvaluations])

  const handleApproveUnit = async (unitId) => {
    try {
      setApprovingUnitId(unitId)
      await (board ? finalApproveUnit : approveUnitEvaluation)(unitId, selectedYear, token)
      showToast(board ? 'Đã phê duyệt kết quả của đơn vị!' : 'Đã thẩm định, chuyển Ban Giám hiệu phê duyệt.')
      setEvalDetailModalOpen(false)
      loadEvaluations()
    } catch (err) {
      showToast(err?.message || 'Có lỗi khi phê duyệt đơn vị', 'error')
    } finally {
      setApprovingUnitId(null)
    }
  }

  const handleOpenUnitEvalDetail = async (unitItem) => {
    setEvalDetailUnit(unitItem)
    setHrEvalNoteInput(unitItem.hrNote || '')
    setEvalDetailFilter('ALL')
    setEvalDetailModalOpen(true)
    setLoadingEvalDetail(true)
    try {
      const detail = await fetchHrUnitEvaluationDetail(unitItem.unitId, selectedYear, token)
      setEvalDetailData(detail)
      if (detail?.summary?.hrNote !== undefined && detail?.summary?.hrNote !== null) {
        setHrEvalNoteInput(detail.summary.hrNote)
      }
    } catch (err) {
      showToast(err?.message || 'Không thể tải chi tiết bảng đánh giá đơn vị', 'error')
    } finally {
      setLoadingEvalDetail(false)
    }
  }

  const handleSaveHrEvalNote = async () => {
    if (!evalDetailUnit) return
    if (!hrEvalNoteInput.trim()) {
      showToast('Vui lòng nhập nội dung ghi chú thẩm định trước khi lưu', 'error')
      return
    }
    try {
      setSavingEvalNote(true)
      await saveHrUnitEvaluationNote(evalDetailUnit.unitId, selectedYear, hrEvalNoteInput.trim(), token)
      showToast('Đã lưu ghi chú thẩm định của Phòng TCCB!')
      loadEvaluations()
      const detail = await fetchHrUnitEvaluationDetail(evalDetailUnit.unitId, selectedYear, token)
      setEvalDetailData(detail)
    } catch (err) {
      showToast(err?.message || 'Không thể lưu ghi chú thẩm định', 'error')
    } finally {
      setSavingEvalNote(false)
    }
  }

  const handleRateLeader = async (item, classification, scores = {}) => {
    if (!classification || !evalDetailUnit) return
    const label = LEADER_RATINGS.find((option) => option.value === classification)?.label
    const unitApproved = evalDetailData?.summary?.status === 'APPROVED'
    if (unitApproved && !window.confirm(`Đơn vị đã được duyệt nên kết quả "${label}" của ${item.fullName} có hiệu lực ngay và không sửa lại được. Tiếp tục?`)) {
      return
    }
    try {
      setRatingLeaderId(item.employeeId)
      await rateUnitLeader({ employeeId: item.employeeId, year: selectedYear, classification, note: item.note, ...scores }, token)
      showToast(`Đã xếp loại ${item.fullName}: ${label}`)
      loadEvaluations()
      const detail = await fetchHrUnitEvaluationDetail(evalDetailUnit.unitId, selectedYear, token)
      setEvalDetailData(detail)
      // Số liệu ở đầu hộp thoại phải theo kết quả vừa lưu
      setEvalDetailUnit((prev) => (prev ? { ...prev, ...detail.summary, unitName: prev.unitName } : prev))
    } catch (err) {
      showToast(err?.message || 'Không thể lưu xếp loại của trưởng đơn vị', 'error')
    } finally {
      setRatingLeaderId(null)
    }
  }

  const handleRejectUnit = async () => {
    if (!evalDetailUnit) return
    if (!hrEvalNoteInput.trim()) {
      showToast('Vui lòng nhập rõ lý do và góp ý trả về cho đơn vị!', 'error')
      return
    }
    try {
      setRejectingUnit(true)
      await (board ? finalRejectUnit : rejectUnitEvaluation)(evalDetailUnit.unitId, selectedYear, hrEvalNoteInput.trim(), token)
      showToast(`Đã trả về bảng đánh giá của ${evalDetailUnit.unitName} để đơn vị chỉnh sửa!`)
      setEvalDetailModalOpen(false)
      loadEvaluations()
    } catch (err) {
      showToast(err?.message || 'Không thể trả về bảng đánh giá', 'error')
    } finally {
      setRejectingUnit(false)
    }
  }

  const handleApproveAll = async () => {
    if (!window.confirm(`Xác nhận ${board ? 'phê duyệt' : 'thẩm định'} TẤT CẢ các đơn vị hợp lệ?`)) {
      return
    }
    try {
      setApprovingAll(true)
      const result = await (board ? finalApproveAll : approveAllUnitsEvaluation)(selectedYear, token)
      showToast(result?.message || 'Đã phê duyệt các đơn vị đủ điều kiện.')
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
  const [requestsError, setRequestsError] = useState('')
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
      setRequestsError('')
    } catch (err) {
      console.error('Lỗi tải danh sách yêu cầu lý lịch:', err)
      setRequests([])
      setRequestsError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoadingRequests(false)
    }
  }, [requestStatusFilter, token])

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
          status: reviewAction,
          reviewComment: reviewNote.trim(),
        },
        token
      )
      showToast(`Đã ${reviewAction === 'APPROVED' ? 'phê duyệt' : 'từ chối'} yêu cầu thành công`)
      setReviewModalOpen(false)
      loadRequests()
      loadDashboardStats()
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

  // 1. Xuất file Excel Danh bạ: tab Danh bạ xuất theo bộ lọc đang chọn, tab khác xuất toàn cơ quan
  const handleExportStaffList = async () => {
    setExportingStaff(true)
    try {
      const count = await exportStaffList({
        filters: activeTab === 'EMPLOYEES' ? { keyword, unitId: selectedUnitFilter } : {},
        fileName: `Danh_Sach_Can_Bo_${new Date().toISOString().slice(0, 10)}.csv`,
        token,
      })
      if (count === 0) showToast('Không có cán bộ nào để xuất', 'error')
      else showToast(`Đã xuất ${count} cán bộ ra file Excel.`)
    } catch (err) {
      showToast('Không xuất được danh bạ: ' + (err?.message || 'Lỗi máy chủ'), 'error')
    } finally {
      setExportingStaff(false)
    }
  }

  // 2. Xuất file Excel Báo cáo Tổng hợp Thi đua 10 Đơn vị Cấp Cơ Quan
  const handleExportEvaluationReport = () => {
    const unitList = evaluationData?.unitItems || evaluationData?.units || []
    if (unitList.length === 0) {
      showToast('Không có dữ liệu thi đua để xuất', 'error')
      return
    }
    const headers = [
      'STT',
      'Mã ĐV',
      'Tên Đơn Vị Trực Thuộc',
      'Trưởng Đơn Vị',
      'Tổng Số Cán Bộ',
      'Đã Hoàn Thành Đánh Giá',
      'HTXSNV (Số lượng)',
      'Tỷ lệ HTXSNV (%)',
      'HTTNV',
      'HTNV',
      'KHTNV',
      'Kiểm Soát Trần (Max 20%)',
      'Trạng Thái Phê Duyệt Cấp Cơ Quan',
      'Ghi Chú Phòng TCCB'
    ]
    const rows = unitList.map((u, idx) => {
      const total = u.totalStaff ?? u.totalEmployees ?? 0
      const evaluated = u.unratedCount !== undefined ? (total - u.unratedCount) : (u.evaluatedCount ?? 0)
      const excPct = u.excellentPercentage ?? u.excellentRatio ?? 0
      const isExceeding = u.isExceedingLimit ?? u.exceedingLimit ?? u.violatingCap ?? false
      const isApproved = u.status === 'APPROVED' || u.approvedByHr === true

      return [
        idx + 1,
        u.unitCode || `DV${String(u.unitId).padStart(2, '0')}`,
        `"${u.unitName || ''}"`,
        `"${u.leaderName || ''}"`,
        total,
        evaluated,
        u.excellentCount ?? 0,
        `${excPct}%`,
        u.goodCount ?? 0,
        u.satisfactoryCount ?? 0,
        u.unsatisfactoryCount ?? 0,
        isExceeding ? 'VƯỢT TRẦN (> 20%)' : 'HỢP LỆ (<= 20%)',
        isApproved
          ? 'ĐÃ PHÊ DUYỆT CẤP CƠ QUAN'
          : u.status === 'REVIEWED'
          ? 'ĐÃ THẨM ĐỊNH CHỜ PHÊ DUYỆT'
          : u.status === 'SUBMITTED'
          ? 'ĐÃ NỘP CHỜ THẨM ĐỊNH'
          : u.status === 'REJECTED'
          ? 'ĐÃ TRẢ VỀ CHỜ SỬA'
          : 'ĐANG DỰ THẢO',
        `"${(u.hrNote || '').replace(/"/g, '""')}"`
      ]
    })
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
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-slate-800 antialiased">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-5 z-50 flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 shadow-md animate-in slide-in-from-top-2 duration-150">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#1e40af]" />
          )}
          <span className="text-[13px] font-medium text-slate-800">{toastMessage.message}</span>
        </div>
      )}

      {/* ==================== 2. THANH TIÊU ĐỀ NGHIỆP VỤ GỌN ==================== */}
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3">
        <div className="mx-auto max-w-7xl flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-gray-900 truncate">
              {board ? 'Ban Giám hiệu: Phê duyệt Đánh giá và Theo dõi Nhân sự' : 'Quản trị Nhân sự Cấp Cơ quan và Hội đồng Thi đua'}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5 truncate">
              Phụ trách: {user?.fullName} (@{user?.username}) • Mẫu 2C-BNV
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!board && (
            <button
              onClick={() => setActiveTab('EMPLOYEES')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded-md hover:bg-blue-800 transition"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              <span>Điều chuyển</span>
            </button>
            )}

            <button
              onClick={() => setActiveTab('EVALUATIONS')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition"
            >
              <Award className="h-3.5 w-3.5 text-blue-700" />
              <span>Hội đồng Thi đua</span>
            </button>

            <button
              onClick={handleExportStaffList}
              disabled={exportingStaff}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-gray-600" />
              <span>{exportingStaff ? 'Đang xuất...' : 'Xuất Excel'}</span>
            </button>

            {!board && (
            <button
              onClick={() => setRetiringModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition"
            >
              <Calendar className="h-3.5 w-3.5 text-gray-600" />
              <span>Nghỉ hưu</span>
              {dashboardStats?.totalRetiringSoon > 0 && (
                <span className="px-1 rounded-[2px] text-[10px] font-bold bg-rose-700 text-white tabular-nums">
                  {dashboardStats.totalRetiringSoon}
                </span>
              )}
            </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-2 space-y-1.5">

        {/* ==================== 3. THANH THÔNG TIN SỐ LIỆU GỌN ==================== */}
        <div className="border border-gray-200 bg-white px-3.5 py-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div className="flex items-baseline gap-1.5 sm:border-r sm:border-gray-200 sm:pr-5">
              <span className="text-gray-500">Tổng quân số:</span>
              <span className="font-bold text-gray-900 tabular-nums text-[13px]">
                {dashboardStats?.totalEmployees ?? '—'}
              </span>
              <span className="text-gray-500">cán bộ</span>
            </div>

            <div className="flex items-baseline gap-1.5 sm:border-r sm:border-gray-200 sm:pr-5">
              <span className="text-gray-500">Sau đại học:</span>
              <span className="font-semibold text-gray-900 tabular-nums">
                {dashboardStats ? `${Math.round(dashboardStats.doctorPercentage + dashboardStats.masterPercentage)}%` : '—'}
              </span>
              <span className="text-gray-400 tabular-nums">
                ({dashboardStats?.totalDoctors ?? '—'} TS / {dashboardStats?.totalMasters ?? '—'} ThS)
              </span>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="text-gray-500">Đảng viên CSVN:</span>
              <span className="font-semibold text-gray-900 tabular-nums">
                {dashboardStats ? `${dashboardStats.partyMemberPercentage}%` : '—'}
              </span>
              <span className="text-gray-400 tabular-nums">
                ({dashboardStats?.totalPartyMembers ?? '—'} đ/c)
              </span>
            </div>
          </div>

          {!board && (
          <button
            type="button"
            onClick={() => setActiveTab('REQUESTS')}
            className="inline-flex items-center gap-1.5 text-xs hover:underline"
          >
            <span className="text-gray-500">Hồ sơ chờ duyệt:</span>
            <span className={`font-bold tabular-nums ${dashboardStats?.pendingProfileRequests > 0 ? 'text-rose-700' : 'text-gray-900'}`}>
              {dashboardStats?.pendingProfileRequests ?? '—'}
            </span>
            <span className="text-blue-700 font-medium">Kiểm tra →</span>
          </button>
          )}
        </div>

        {/* ==================== 4. NAVIGATION TABS ==================== */}
        <div className="flex items-center border-b border-gray-200 overflow-x-auto gap-0.5">
          <button
            onClick={() => setActiveTab('OVERVIEW')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'OVERVIEW'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Tổng Quan 10 Đơn Vị</span>
          </button>

          <button
            onClick={() => setActiveTab('EMPLOYEES')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'EMPLOYEES'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>{board ? 'Danh Bạ Cán Bộ' : 'Danh Bạ & Điều Chuyển'}</span>
          </button>

          <button
            onClick={() => setActiveTab('EVALUATIONS')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'EVALUATIONS'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Hội Đồng Thi Đua</span>
            {(evaluationData?.exceedingLimitCount || evaluationData?.totalViolatingUnits) > 0 && (
              <span className="ml-1 px-1 rounded-[2px] text-[10px] bg-rose-700 text-white font-bold tabular-nums">
                {evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits}
              </span>
            )}
          </button>

          {!board && (
          <button
            onClick={() => setActiveTab('REQUESTS')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'REQUESTS'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Thẩm Định Lý Lịch</span>
            {dashboardStats?.pendingProfileRequests > 0 && (
              <span className="ml-1 px-1 rounded-[2px] text-[10px] bg-rose-700 text-white font-bold tabular-nums">
                {dashboardStats.pendingProfileRequests}
              </span>
            )}
          </button>
          )}
        </div>

        {/* =========================================================================
            TAB 1: TỔNG QUAN 10 ĐƠN VỊ TRỰC THUỘC
           ========================================================================= */}
        {activeTab === 'OVERVIEW' && (
          <div className="bg-white border border-gray-200 overflow-hidden">
            <div className="px-4 py-2 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-gray-500" />
                <h3 className="font-semibold text-gray-900 text-[13px]">
                  Bảng Cơ Cấu Nhân Sự &amp; Trình Độ 10 Đơn Vị Trực Thuộc
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {!board && (
                <button
                  onClick={() => setRetiringModalOpen(true)}
                  className="text-xs font-medium text-blue-700 hover:underline px-2 py-1"
                >
                  Xem DS cận nghỉ hưu
                </button>
                )}
                <button
                  onClick={loadDashboardStats}
                  className="inline-flex items-center gap-1 text-xs text-gray-700 font-medium px-2.5 py-1 rounded-md border border-gray-300 bg-white hover:bg-gray-50 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingStats ? 'animate-spin' : ''}`} />
                  Làm mới
                </button>
              </div>
            </div>

            {loadingStats ? (
              <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
                <p className="text-xs">Đang tải dữ liệu 10 đơn vị...</p>
              </div>
            ) : statsError ? (
              <LoadError what="dữ liệu các đơn vị" message={statsError} />
            ) : !dashboardStats?.unitOverviews || dashboardStats.unitOverviews.length === 0 ? (
              <div className="py-10 text-center text-xs text-gray-400">
                Chưa có dữ liệu đơn vị trực thuộc.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-gray-100 text-gray-700 text-xs font-medium uppercase tracking-wide border-b border-gray-300">
                      <th className="px-3 py-2 w-16 text-center border-r border-gray-200">Mã ĐV</th>
                      <th className="px-3 py-2 border-r border-gray-200">Tên Đơn Vị Trực Thuộc</th>
                      <th className="px-3 py-2 border-r border-gray-200">Trưởng Đơn Vị</th>
                      <th className="px-3 py-2 text-right border-r border-gray-200">Quân Số</th>
                      <th className="px-3 py-2 text-right border-r border-gray-200">Tiến Sĩ</th>
                      <th className="px-3 py-2 text-right border-r border-gray-200">Thạc Sĩ</th>
                      <th className="px-3 py-2 text-right border-r border-gray-200">Đảng Viên</th>
                      <th className="px-3 py-2 text-right border-r border-gray-200">Nghỉ Hưu (≤3 năm)</th>
                      <th className="px-3 py-2 text-center">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {dashboardStats.unitOverviews.map((u) => {
                      const pct = dashboardStats.totalEmployees > 0
                        ? Math.round((u.totalStaff / dashboardStats.totalEmployees) * 100)
                        : 0
                      return (
                        <tr key={u.unitId} className="hover:bg-gray-50 transition-colors">
                          <td className="px-3 py-2 text-center font-mono font-semibold text-xs text-gray-700 border-r border-gray-200">
                            {u.unitCode}
                          </td>
                          <td className="px-3 py-2 font-medium text-gray-900 border-r border-gray-200">
                            {u.unitName}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-700 border-r border-gray-200">
                            {u.leaderName}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                            <span className="font-semibold text-gray-900">{u.totalStaff}</span>
                            <span className="text-[11px] text-gray-400 ml-1">({pct}%)</span>
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                            <span className="font-medium text-gray-800">{u.doctorCount}</span>
                            <span className="text-[11px] text-gray-500 ml-1">({u.doctorPercentage}%)</span>
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                            <span className="font-medium text-gray-800">{u.masterCount}</span>
                            <span className="text-[11px] text-gray-500 ml-1">({u.masterPercentage}%)</span>
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                            <span className="font-medium text-gray-800">{u.partyMemberCount}</span>
                            <span className="text-[11px] text-gray-500 ml-1">({u.partyMemberPercentage}%)</span>
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                            {u.retiringSoonCount > 0 ? (
                              <button
                                onClick={() => !board && setRetiringModalOpen(true)}
                                title="Bấm để xem danh sách cán bộ cận nghỉ hưu"
                                className="text-rose-700 hover:underline font-semibold text-xs"
                              >
                                {u.retiringSoonCount} CB
                              </button>
                            ) : (
                              <span className="text-gray-400 text-xs">0</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <button
                              onClick={() => handleFilterByUnit(u.unitId)}
                              className="text-xs text-blue-700 hover:underline"
                            >
                              Xem cán bộ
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
        )}

        {/* =========================================================================
            TAB 2: DANH BẠ CÁN BỘ & ĐIỀU CHUYỂN
           ========================================================================= */}
        {activeTab === 'EMPLOYEES' && (
          <div className="space-y-3">
            {/* Thanh tìm kiếm và lọc */}
            <div className="border border-gray-200 bg-white px-3 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-gray-400" />
                  <select
                    value={selectedUnitFilter}
                    onChange={(e) => {
                      setSelectedUnitFilter(e.target.value)
                      setPage(0)
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
                  >
                    <option value="">-- Toàn cơ quan (Tất cả 10 đơn vị) --</option>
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
                  className="flex items-center gap-1.5"
                >
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Tìm tên, mã CB, CCCD..."
                      className="w-52 pl-8 pr-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition"
                  >
                    Tìm kiếm
                  </button>
                </form>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="text-xs text-gray-500 font-medium tabular-nums">
                  Tổng cộng: <span className="font-semibold text-gray-900">{totalElements}</span> cán bộ
                </div>
                <button
                  onClick={handleExportStaffList}
                  disabled={exportingStaff || loadingEmployees || employees.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-md text-xs font-medium transition disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 text-gray-600" />
                  <span>Xuất Excel</span>
                </button>
                {!board && (
                <button
                  type="button"
                  onClick={() => setShowSeparated(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-md text-xs font-medium transition"
                >
                  Đã nghỉ
                </button>
                )}
              </div>
            </div>

            {/* Bảng danh bạ */}
            <div className="bg-white border border-gray-200 overflow-hidden">
              {loadingEmployees ? (
                <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
                  <p className="text-xs">Đang tải danh sách cán bộ...</p>
                </div>
              ) : employeesError ? (
                <LoadError what="danh sách cán bộ" message={employeesError} />
              ) : employees.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  Không tìm thấy cán bộ nào phù hợp.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-gray-100 text-gray-700 text-xs font-medium uppercase tracking-wide border-b border-gray-300">
                        <th className="px-3 py-2 border-r border-gray-200">Cán bộ</th>
                        <th className="px-3 py-2 border-r border-gray-200">Mã CB / CCCD</th>
                        <th className="px-3 py-2 border-r border-gray-200">Đơn vị công tác</th>
                        <th className="px-3 py-2 border-r border-gray-200">Chức vụ / Ngạch</th>
                        <th className="px-3 py-2 border-r border-gray-200">Trình độ</th>
                        <th className="px-3 py-2 text-center border-r border-gray-200">Trạng thái</th>
                        <th className="px-3 py-2 text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {employees.map((emp) => (
                        <tr key={emp.employeeId} className="hover:bg-gray-50 transition-colors">
                          <td className="px-3 py-2 border-r border-gray-200">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-sm bg-gray-100 border border-gray-300 text-gray-700 font-semibold flex items-center justify-center text-[10px] shrink-0">
                                {emp.birthName ? getInitials(emp.birthName) : 'CB'}
                              </div>
                              <div>
                                <div className="font-medium text-gray-900 leading-tight">{emp.birthName}</div>
                                <div className="text-[11px] text-gray-500">
                                  {emp.gender || 'Nam'} • {formatDate(emp.dateOfBirth) || '—'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2 font-mono text-xs tabular-nums border-r border-gray-200">
                            <div className="font-medium text-gray-800">{emp.employeeCode}</div>
                            <div className="text-[11px] text-gray-500">{emp.identityNumber || '—'}</div>
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-800 border-r border-gray-200">
                            {units.find((unit) => unit.unitId === emp.unitId)?.unitName || 'Chưa gán đơn vị'}
                          </td>
                          <td className="px-3 py-2 text-xs border-r border-gray-200">
                            <div className="font-medium text-gray-800">{emp.currentPosition || 'Cán bộ'}</div>
                            <div className="text-[11px] text-gray-500">{emp.civilServiceRank || '—'}</div>
                            <div className={`text-[11px] ${emp.staffCategory ? 'text-gray-500' : 'font-medium text-amber-700'}`}>
                              {staffCategoryLabel(emp.staffCategory)}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-700 border-r border-gray-200">
                            {emp.highestQualification || 'Đại học'}
                          </td>
                          <td className="px-3 py-2 text-center border-r border-gray-200">
                            <span
                              className={`inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium border leading-5 ${
                                emp.profileStatus === 'APPROVED'
                                  ? 'bg-gray-100 text-gray-700 border-gray-300'
                                  : 'bg-amber-50 text-amber-800 border-amber-300'
                              }`}
                            >
                              {emp.profileStatus === 'APPROVED' ? 'Đã chuẩn hóa' : 'Đang cập nhật'}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => setViewRecordStaff(emp)}
                                title="Xem Lý lịch 2C-BNV"
                                className="p-1 text-gray-600 hover:text-blue-700 hover:bg-gray-100 rounded-md border border-gray-300 transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setFilesStaff(emp)}
                                title="Xem hồ sơ số hóa"
                                aria-label={`Xem hồ sơ số hóa của ${emp.birthName}`}
                                className="p-1 text-gray-600 hover:text-blue-700 hover:bg-gray-100 rounded-md border border-gray-300 transition"
                              >
                                <Paperclip className="w-3.5 h-3.5" />
                              </button>
                              {!board && (
                              <button
                                onClick={() => setTransferringEmployee(emp)}
                                title="Điều chuyển cán bộ"
                                className="px-2.5 py-1 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition flex items-center gap-1"
                              >
                                <ArrowRightLeft className="w-3 h-3" />
                                Điều chuyển
                              </button>
                              )}
                              {!board && (
                              <button
                                type="button"
                                onClick={() => setLeavingEmployee(emp)}
                                title="Ghi nhận nghỉ hưu, thôi việc, chuyển đi"
                                className="px-2 py-1 text-xs font-medium text-rose-700 border border-rose-300 bg-white hover:bg-rose-50 rounded-md transition"
                              >
                                Cho nghỉ
                              </button>
                              )}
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
                <div className="px-3 py-2 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-xs text-gray-600 tabular-nums">
                  <div>
                    Trang <strong>{page + 1}</strong> / {totalPages} (Tổng số <strong>{totalElements}</strong> cán bộ)
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 transition"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      disabled={page >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 transition"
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
            TAB 3: HỘI ĐỒNG THI ĐUA CẤP CƠ QUAN (NGHỊ ĐỊNH 90/2020)
           ========================================================================= */}
        {activeTab === 'EVALUATIONS' && (
          <div className="space-y-3">
            <div className="border border-gray-200 bg-white px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-gray-500 shrink-0" />
                <div>
                  <h3 className="font-semibold text-gray-900 text-[13px]">
                    Hội Đồng Thi Đua Cấp Cơ Quan — {board ? 'Phê Duyệt' : 'Thẩm Định'} Kết Quả Đánh Giá
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    {evaluationData?.scored
                      ? 'Thang 100 điểm theo NĐ 233/2026 và NĐ 335/2025: số Hoàn thành xuất sắc nhiệm vụ (HTXSNV) không quá 20% số người Hoàn thành tốt.'
                      : 'Căn cứ Nghị định 90/2020/NĐ-CP: Tỷ lệ Hoàn thành xuất sắc nhiệm vụ (HTXSNV) không vượt quá 20% tổng số cán bộ.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
                  <span>Năm:</span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="px-2.5 py-1 bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 outline-none text-xs font-semibold text-gray-800"
                  >
                    {evaluationYears().map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleExportEvaluationReport}
                  disabled={loadingEvaluations || !(evaluationData?.unitItems?.length || evaluationData?.units?.length)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-md text-xs font-medium transition disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 text-gray-600" />
                  <span>Xuất Báo Cáo</span>
                </button>

                <button
                  onClick={handleApproveAll}
                  disabled={approvingAll || loadingEvaluations || Boolean(evaluationsError)}
                  className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {approvingAll ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  {board ? 'Phê duyệt tất cả đơn vị hợp lệ' : 'Thẩm định tất cả đơn vị hợp lệ'}
                </button>
              </div>
            </div>

            {/* Banner Kiểm Soát Trần 20% */}
            {evaluationData && (
              <div
                className={`px-3.5 py-2 border border-l-4 flex items-center gap-2.5 text-xs ${
                  (evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits) > 0
                    ? 'bg-rose-50/70 border-rose-200 border-l-rose-700 text-rose-900'
                    : 'bg-white border-gray-200 border-l-gray-500 text-gray-800'
                }`}
              >
                {(evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits) > 0 ? (
                  <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0" />
                ) : (
                  <Shield className="w-4 h-4 text-gray-600 shrink-0" />
                )}
                <div>
                  <span className="font-semibold">
                    {(evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits) > 0
                      ? `CẢNH BÁO: Phát hiện ${evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits} đơn vị vượt trần 20% HTXSNV. `
                      : 'TUÂN THỦ QUY ĐỊNH: Tất cả các đơn vị đều đảm bảo tỷ lệ HTXSNV ≤ 20% quy định. '}
                  </span>
                  <span className="text-gray-600">
                    {(evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits) > 0
                      ? 'Cần trả về để đơn vị điều chỉnh trước khi duyệt.'
                      : 'Đơn vị đã nộp có thể tiến hành thẩm định và ký duyệt Cấp Cơ Quan.'}
                  </span>
                </div>
              </div>
            )}

            {/* Bảng tổng hợp thi đua */}
            <div className="bg-white border border-gray-200 overflow-hidden">
              {loadingEvaluations ? (
                <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
                  <p className="text-xs">Đang tải bảng tổng hợp thi đua 10 đơn vị...</p>
                </div>
              ) : evaluationsError ? (
                <LoadError what={`bảng thi đua năm ${selectedYear}`} message={evaluationsError} />
              ) : !evaluationData ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  Không có dữ liệu thi đua cho năm {selectedYear}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-gray-100 text-gray-700 text-xs font-medium uppercase tracking-wide border-b border-gray-300">
                        <th className="px-3 py-2 border-r border-gray-200">Đơn Vị / Trưởng ĐV</th>
                        <th className="px-2.5 py-2 text-right border-r border-gray-200">Tổng</th>
                        <th className="px-2.5 py-2 text-right border-r border-gray-200">Đã Xét</th>
                        <th className="px-2.5 py-2 text-right bg-gray-200/60 border-r border-gray-200">Xuất Sắc (≤20%)</th>
                        <th className="px-2.5 py-2 text-right border-r border-gray-200">Tốt</th>
                        <th className="px-2.5 py-2 text-right border-r border-gray-200">Hoàn Thành</th>
                        <th className="px-2.5 py-2 text-right border-r border-gray-200">KHT</th>
                        <th className="px-2.5 py-2 text-right border-r border-gray-200">Chờ Xét</th>
                        <th className="px-3 py-2 text-center border-r border-gray-200">Trần 20%</th>
                        <th className="px-3 py-2 text-center border-r border-gray-200">Trạng Thái</th>
                        <th className="px-3 py-2 text-center">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {(evaluationData.unitItems || evaluationData.units || []).map((u) => {
                        const total = u.totalStaff ?? u.totalEmployees ?? 0
                        const evaluated = u.unratedCount !== undefined ? (total - u.unratedCount) : (u.evaluatedCount ?? 0)
                        const unrated = u.unratedCount ?? Math.max(0, total - evaluated)
                        const excPct = u.excellentPercentage ?? u.excellentRatio ?? 0
                        const isExceeding = u.isExceedingLimit ?? u.exceedingLimit ?? u.violatingCap ?? false
                        const isApproved = u.status === 'APPROVED' || u.approvedByHr === true
                        const isSubmitted = board ? Boolean(u.awaitingBoard) : u.status === 'SUBMITTED'
                        const isReviewed = u.status === 'REVIEWED'
                        const isRejected = u.status === 'REJECTED'

                        return (
                          <tr
                            key={u.unitId}
                            className={`hover:bg-gray-50 transition-colors ${
                              isExceeding ? 'bg-rose-50/40' : ''
                            }`}
                          >
                            <td className="px-3 py-2 border-r border-gray-200">
                              <div className="font-medium text-gray-900 leading-tight">{u.unitName}</div>
                              <div className="flex items-center gap-1 mt-0.5 text-[11px] text-gray-500">
                                <span className="font-mono font-medium text-gray-600">{u.unitCode || `DV${String(u.unitId).padStart(2, '0')}`}</span>
                                <span>•</span>
                                <span className={u.missingLeader ? 'font-medium text-rose-700' : ''}>{u.leaderName || 'Trưởng đơn vị'}</span>
                              </div>
                              {u.missingLeader && (
                                <div className="mt-0.5 text-[11px] text-rose-700">
                                  Không ai chấm được đơn vị này. Nhờ Quản trị hệ thống gán vai trò Trưởng đơn vị.
                                </div>
                              )}
                              {u.viewerIsLeader && (
                                <div className="mt-0.5 text-[11px] text-amber-800">
                                  Bạn là Trưởng đơn vị này nên không tự xếp loại được. Ban Giám hiệu sẽ xếp loại.
                                </div>
                              )}
                            </td>
                            <td className="px-2.5 py-2 text-right font-semibold text-gray-800 tabular-nums border-r border-gray-200">
                              {total}
                            </td>
                            <td className="px-2.5 py-2 text-right tabular-nums text-gray-700 border-r border-gray-200">
                              <span className="font-medium">{evaluated}</span>
                              <span className="text-[11px] text-gray-400">/{total}</span>
                            </td>
                            <td className="px-2.5 py-2 text-right bg-gray-50/80 tabular-nums border-r border-gray-200">
                              <span className={`font-semibold ${isExceeding ? 'text-rose-700' : 'text-gray-900'}`}>
                                {u.excellentCount ?? 0}
                              </span>
                              <span className="text-[11px] text-gray-500 ml-1">({excPct}%)</span>
                            </td>
                            <td className="px-2.5 py-2 text-right text-gray-800 tabular-nums border-r border-gray-200">
                              {u.goodCount ?? 0}
                            </td>
                            <td className="px-2.5 py-2 text-right text-gray-800 tabular-nums border-r border-gray-200">
                              {u.satisfactoryCount ?? 0}
                            </td>
                            <td className="px-2.5 py-2 text-right text-gray-800 tabular-nums border-r border-gray-200">
                              {u.unsatisfactoryCount ?? 0}
                            </td>
                            <td className="px-2.5 py-2 text-right text-gray-500 tabular-nums border-r border-gray-200">
                              {unrated}
                            </td>
                            <td className="px-3 py-2 text-center border-r border-gray-200">
                              {isExceeding ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-800 border border-rose-300 leading-5">
                                  <AlertTriangle className="w-3 h-3" /> Vượt ({excPct}%)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0 rounded-sm text-[11px] font-medium bg-gray-100 text-gray-700 border border-gray-300 leading-5">
                                  <Check className="w-3 h-3 text-gray-600" /> Hợp lệ
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-center border-r border-gray-200">
                              <div className="flex flex-col items-center gap-0.5">
                                <span
                                  className={`inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium border whitespace-nowrap leading-5 ${
                                    isApproved
                                      ? 'bg-gray-800 text-white border-gray-800'
                                      : isSubmitted || isReviewed
                                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                                      : isRejected
                                      ? 'bg-rose-50 text-rose-700 border-rose-300'
                                      : 'bg-gray-100 text-gray-600 border-gray-300'
                                  }`}
                                >
                                  {isApproved
                                    ? 'ĐÃ PHÊ DUYỆT'
                                    : isReviewed
                                    ? 'CHỜ BGH DUYỆT'
                                    : u.status === 'SUBMITTED'
                                    ? 'CHỜ TCCB THẨM ĐỊNH'
                                    : isRejected
                                    ? 'TRẢ VỀ SỬA'
                                    : 'DỰ THẢO'}
                                </span>
                                {u.hrNote && (
                                  <span
                                    className="text-[11px] text-gray-500 italic max-w-[140px] truncate"
                                    title={u.hrNote}
                                  >
                                    "{u.hrNote}"
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenUnitEvalDetail(u)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:text-blue-700 transition"
                                  title="Xem danh sách chi tiết cán bộ, ghi chú hoặc trả về đơn vị"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Chi tiết</span>
                                </button>

                                <button
                                  onClick={() => handleApproveUnit(u.unitId)}
                                  disabled={isApproved || isExceeding || approvingUnitId === u.unitId || !isSubmitted}
                                  title={
                                    isApproved
                                      ? 'Đã phê duyệt chính thức'
                                      : !isSubmitted
                                      ? board ? 'Chỉ duyệt được đơn vị Phòng TCCB đã thẩm định' : 'Chỉ thẩm định được đơn vị đang chờ'
                                      : isExceeding
                                      ? 'Đơn vị vượt trần 20%, hãy trả về để chỉnh sửa'
                                      : 'Phê duyệt chính thức Cấp Cơ Quan'
                                  }
                                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                                    isApproved || !isSubmitted || isExceeding
                                      ? 'text-gray-400 bg-gray-100 border border-gray-200 cursor-not-allowed'
                                      : 'text-white bg-blue-700 hover:bg-blue-800'
                                  }`}
                                >
                                  {approvingUnitId === u.unitId
                                    ? 'Đang duyệt...'
                                    : isApproved
                                    ? 'Đã duyệt'
                                    : board
                                    ? 'Duyệt'
                                    : isReviewed
                                    ? 'Đã thẩm định'
                                    : 'Thẩm định'}
                                </button>
                              </div>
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
            TAB 4: THẨM ĐỊNH YÊU CẦU BỔ SUNG LÝ LỊCH TOÀN CƠ QUAN
           ========================================================================= */}
        {activeTab === 'REQUESTS' && (
          <div className="space-y-3">
            <div className="border border-gray-200 bg-white px-3 py-2.5 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Filter className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-xs font-semibold text-gray-700">Trạng thái:</span>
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
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                        requestStatusFilter === st.key
                          ? 'bg-blue-700 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={loadRequests}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-gray-700 hover:text-blue-700 rounded-md border border-gray-300 bg-white hover:bg-gray-50 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Làm mới</span>
              </button>
            </div>

            <div className="bg-white border border-gray-200 overflow-hidden">
              {loadingRequests ? (
                <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
                  <p className="text-xs">Đang tải danh sách yêu cầu lý lịch...</p>
                </div>
              ) : requestsError ? (
                <LoadError what="yêu cầu bổ sung lý lịch" message={requestsError} />
              ) : requests.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  Không có yêu cầu bổ sung lý lịch nào.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-gray-100 text-gray-700 text-xs font-medium uppercase tracking-wide border-b border-gray-300">
                        <th className="px-3 py-2 border-r border-gray-200">Cán Bộ Gửi</th>
                        <th className="px-3 py-2 border-r border-gray-200">Đơn Vị</th>
                        <th className="px-3 py-2 bg-gray-200/70 border-r border-gray-200">Phần Mục Thay Đổi</th>
                        <th className="px-3 py-2 border-r border-gray-200">Lý Do / Căn Cứ</th>
                        <th className="px-3 py-2 text-center border-r border-gray-200">Ngày Gửi</th>
                        <th className="px-3 py-2 text-center border-r border-gray-200">Trạng Thái</th>
                        <th className="px-3 py-2 text-center">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {requests.map((r) => {
                        const reqStatus = r.requestStatus || r.status
                        return (
                          <tr key={r.requestId} className="hover:bg-gray-50 transition-colors">
                            <td className="px-3 py-2 border-r border-gray-200">
                              <div className="font-medium text-gray-900">{r.requesterName || r.employeeName || `CB #${r.employeeId}`}</div>
                              <div className="text-[11px] text-gray-500 font-mono">
                                {r.employeeCode || `ID: ${r.employeeId}`}
                              </div>
                            </td>
                            <td className="px-3 py-2 text-xs text-gray-700 border-r border-gray-200">
                              {r.unitName || '—'}
                            </td>
                            <td className="px-3 py-2 text-xs bg-gray-50/90 border-r border-gray-200">
                              <span className="font-medium text-gray-900">
                                {r.requestTitle || r.sectionName || 'Cập nhật lý lịch'}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-xs text-gray-600 max-w-xs truncate border-r border-gray-200" title={r.requestDescription || r.requestReason || ''}>
                              {r.requestDescription || r.requestReason || 'Bổ sung thông tin hồ sơ'}
                            </td>
                            <td className="px-3 py-2 text-xs text-gray-500 text-center tabular-nums border-r border-gray-200">
                              {r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : '—'}
                            </td>
                            <td className="px-3 py-2 text-center border-r border-gray-200">
                              <span
                                className={`inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium border leading-5 ${
                                  reqStatus === 'APPROVED'
                                    ? 'bg-gray-800 text-white border-gray-800'
                                    : reqStatus === 'REJECTED'
                                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                                    : 'bg-amber-50 text-amber-800 border-amber-300'
                                }`}
                              >
                                {reqStatus === 'APPROVED'
                                  ? 'Đã duyệt'
                                  : reqStatus === 'REJECTED'
                                  ? 'Từ chối'
                                  : 'Chờ duyệt'}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-center">
                              {reqStatus === 'PENDING' ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => handleOpenReview(r, 'APPROVED')}
                                    className="px-2.5 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition inline-flex items-center gap-1"
                                  >
                                    <Check className="w-3 h-3" />
                                    Duyệt
                                  </button>
                                  <button
                                    onClick={() => handleOpenReview(r, 'REJECTED')}
                                    className="px-2.5 py-1 bg-white hover:bg-rose-50 text-rose-700 rounded-md text-xs font-medium transition border border-rose-300 inline-flex items-center gap-1"
                                  >
                                    <X className="w-3 h-3" />
                                    Từ chối
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-gray-400 italic">Đã xử lý</span>
                              )}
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

      </div>

      {/* =========================================================================
          MODALS
         ========================================================================= */}
      {showSeparated && <SeparatedListModal onClose={() => setShowSeparated(false)} />}
      {leavingEmployee && (
        <SeparateEmployeeModal
          employee={leavingEmployee}
          onClose={() => setLeavingEmployee(null)}
          onDone={(message) => {
            setLeavingEmployee(null)
            showToast(message || 'Đã ghi nhận quyết định nghỉ')
            loadEmployees()
            loadDashboardStats()
          }}
        />
      )}

      {filesStaff && <StaffFilesModal staff={filesStaff} onClose={() => setFilesStaff(null)} />}

      {/* 1. Modal xem Sơ yếu lý lịch chuẩn 2C-BNV */}
      <StaffRecordModal
        isOpen={Boolean(viewRecordStaff)}
        onClose={() => setViewRecordStaff(null)}
        staff={viewRecordStaff}
        staffList={employees}
        onSelectStaff={(nextStaff) => setViewRecordStaff(nextStaff)}
        unitName={viewRecordStaff?.unitName || ''}
      />

      {/* 2. Modal điều chuyển cán bộ liên đơn vị */}
      {transferringEmployee && (
        <TransferEmployeeModal
          isOpen={Boolean(transferringEmployee)}
          onClose={() => setTransferringEmployee(null)}
          employee={{
            ...transferringEmployee,
            unitName: units.find((unit) => unit.unitId === transferringEmployee.unitId)?.unitName,
          }}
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
                  {selectedRequest.requesterName || selectedRequest.employeeName || `CB #${selectedRequest.employeeId}`}
                </span>
              </div>

              <RequestedChangePreview request={selectedRequest} />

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

      {/* 4. Modal Kế hoạch Cán bộ Cận Nghỉ hưu toàn cơ quan */}
      <RetiringSoonModal
        isOpen={retiringModalOpen}
        onClose={() => setRetiringModalOpen(false)}
        token={token}
      />

      {/* 5. Modal Xem Chi Tiết, Ghi Chú & Trả Về Bảng Thi Đua Đơn Vị (TCCB) */}
      {evalDetailModalOpen && evalDetailUnit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden rounded-md bg-white shadow-xl border border-slate-300">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5 shrink-0">
              <div className="flex items-center gap-3">
                <Award className="w-5 h-5 text-[#1e40af] shrink-0" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {board ? 'Phê Duyệt' : 'Thẩm Định'} Thi Đua Năm {selectedYear} — {evalDetailUnit.unitName}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                        (evalDetailData?.summary?.status || evalDetailUnit.status) === 'APPROVED'
                          ? 'bg-slate-800 text-white border-slate-800'
                          : (evalDetailData?.summary?.status || evalDetailUnit.status) === 'SUBMITTED'
                          ? 'bg-blue-50 text-[#1e40af] border-blue-300'
                          : (evalDetailData?.summary?.status || evalDetailUnit.status) === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700 border-rose-300'
                          : 'bg-slate-100 text-slate-700 border-slate-300'
                      }`}
                    >
                      {evalDetailData?.summary?.statusLabel || evalDetailUnit.statusLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Trưởng đơn vị: <strong className="text-slate-700">{evalDetailUnit.leaderName}</strong> • Tổng{' '}
                    <strong className="text-slate-700">{evalDetailUnit.totalStaff}</strong> cán bộ •{' '}
                    HTXSNV: <strong className={evalDetailUnit.isExceedingLimit ? 'text-rose-700' : 'text-[#1e40af]'}>
                      {evalDetailUnit.excellentCount} ({evalDetailUnit.excellentPercentage}%)
                    </strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEvalDetailModalOpen(false)}
                className="p-1.5 rounded text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Filter chips trong Modal */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 flex-wrap text-xs">
                  {[
                    { key: 'ALL', label: `Tất cả (${evalDetailData?.items?.length || 0})` },
                    { key: 'EXCELLENT', label: `Xuất sắc (${evalDetailUnit.excellentCount ?? 0})` },
                    { key: 'GOOD', label: `Tốt (${evalDetailUnit.goodCount ?? 0})` },
                    { key: 'SATISFACTORY', label: `Hoàn thành (${evalDetailUnit.satisfactoryCount ?? 0})` },
                    { key: 'UNSATISFACTORY', label: `Không HT (${evalDetailUnit.unsatisfactoryCount ?? 0})` },
                    { key: 'UNRATED', label: `Chưa xét (${evalDetailUnit.unratedCount ?? 0})` },
                  ].map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setEvalDetailFilter(chip.key)}
                      className={`px-2.5 py-1 rounded font-semibold transition ${
                        evalDetailFilter === chip.key
                          ? 'bg-[#1e40af] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bảng chi tiết từng cán bộ */}
              {loadingEvalDetail ? (
                <div className="py-12 text-center text-slate-400 flex flex-col items-center gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-[#1e40af]" />
                  <p className="text-xs">Đang tải danh sách cán bộ của đơn vị...</p>
                </div>
              ) : (
                <div className="rounded-md border border-slate-300 overflow-hidden">
                  <div className="max-h-72 overflow-y-auto">
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead className="sticky top-0 bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[11px]">
                        <tr className="divide-x divide-slate-200">
                          <th className="py-2 px-3 w-12 text-center">STT</th>
                          <th className="py-2 px-3">Cán Bộ</th>
                          <th className="py-2 px-3">Chức Vụ / Ngạch</th>
                          <th className="py-2 px-3 text-center">Điểm / Xếp Loại</th>
                          <th className="py-2 px-3">Nhận Xét / Đề Xuất Đơn Vị</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {(evalDetailData?.items || [])
                          .filter((item) => evalDetailFilter === 'ALL' || (item.classification || 'UNRATED') === evalDetailFilter)
                          .map((item, idx) => {
                            const isRated = Boolean(item.classification) && item.classification !== 'UNRATED'
                            const canRateLeader =
                              board &&
                              item.unitLeader &&
                              ['SUBMITTED', 'REVIEWED', 'APPROVED'].includes(evalDetailData?.summary?.status) &&
                              !(item.status === 'APPROVED' && isRated)
                            return (
                            <tr key={item.employeeId} className="hover:bg-slate-50 divide-x divide-slate-200">
                              <td className="py-2 px-3 text-center font-mono text-xs text-slate-500">{idx + 1}</td>
                              <td className="py-2 px-3">
                                <div className="font-semibold text-slate-900">{item.fullName}</div>
                                <div className="font-mono text-[11px] text-slate-500">{item.employeeCode}</div>
                                {(item.transferNote || item.unitLeader) && (
                                  <div className="text-[11px] text-amber-800">
                                    {item.transferNote || 'Trưởng đơn vị, do Phòng TCCB xếp loại'}
                                  </div>
                                )}
                              </td>
                              <td className="py-2 px-3 text-xs">
                                <div className="font-medium text-slate-800">{item.currentPosition}</div>
                                <div className="text-[11px] text-slate-500">{item.civilServiceRank}</div>
                              </td>
                              <td className="py-2 px-3 text-center">
                                {canRateLeader && evalDetailData?.summary?.scored ? (
                                  <LeaderRatingForm
                                    key={`${item.employeeId}-${item.evaluatedAt || ''}`}
                                    item={item}
                                    options={LEADER_RATINGS}
                                    disabled={ratingLeaderId === item.employeeId}
                                    onSave={handleRateLeader}
                                  />
                                ) : canRateLeader ? (
                                  <select
                                    aria-label={`Xếp loại ${item.fullName}`}
                                    value={isRated ? item.classification : ''}
                                    disabled={ratingLeaderId === item.employeeId}
                                    onChange={(e) => handleRateLeader(item, e.target.value)}
                                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-[#1e40af] outline-none disabled:opacity-50"
                                  >
                                    <option value="" disabled>Chọn xếp loại</option>
                                    {LEADER_RATINGS.map((option) => (
                                      <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                  </select>
                                ) : (
                                <span
                                  className={`inline-block px-2 py-0.5 rounded font-bold text-[11px] border ${
                                    item.classification === 'EXCELLENT'
                                      ? 'bg-blue-50 text-[#1e40af] border-blue-300'
                                      : item.classification === 'GOOD'
                                      ? 'bg-slate-100 text-slate-800 border-slate-300'
                                      : item.classification === 'SATISFACTORY'
                                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                                      : item.classification === 'UNSATISFACTORY'
                                      ? 'bg-rose-50 text-rose-700 border-rose-300'
                                      : 'bg-slate-50 text-slate-500 border-slate-200'
                                  }`}
                                >
                                  {item.classificationLabel || 'Chưa đánh giá'}
                                  {item.generalScore != null && ` · ${Number(item.generalScore) + Number(item.resultScore)} điểm`}
                                </span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-xs text-slate-700">
                                {item.note ? (
                                  <span>{item.note}</span>
                                ) : (
                                  <span className="italic text-slate-400">Không có ghi chú</span>
                                )}
                              </td>
                            </tr>
                            )
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {['SUBMITTED', 'REVIEWED', 'APPROVED'].includes(evalDetailData?.summary?.status) &&
                evalDetailData.items?.some((item) => item.unitLeader && (item.classification || 'UNRATED') === 'UNRATED') && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-300 rounded p-3">
                  {board
                    ? 'Trưởng đơn vị chưa có xếp loại, vui lòng chấm ở cột "Điểm / Xếp Loại".'
                    : 'Trưởng đơn vị chưa có xếp loại. Ban Giám hiệu là người xếp loại trưởng đơn vị.'}
                </p>
              )}

              {/* Khu vực Thẩm định & Ghi chú của Phòng TCCB */}
              {(() => {
                const currentStatus = evalDetailData?.summary?.status || evalDetailUnit.status
                const isUnitApproved = currentStatus === 'APPROVED'
                const isUnitSubmitted = board ? Boolean(evalDetailUnit.awaitingBoard) : currentStatus === 'SUBMITTED'
                const isUnitDraft = currentStatus === 'DRAFT'

                return (
                  <div className="rounded-md border border-slate-300 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                        <MessageSquare className="w-4 h-4 text-[#1e40af]" />
                        <span>{board ? 'Lý do trả về của Ban Giám hiệu' : 'Ý kiến thẩm định / Ghi chú hoặc Lý do trả về của Phòng TCCB'}</span>
                      </div>
                      {isUnitApproved && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-slate-800 px-2 py-0.5 rounded">
                          <Lock className="w-3 h-3" /> Đã phê duyệt & Đóng băng hoàn toàn
                        </span>
                      )}
                    </div>

                    {isUnitDraft ? (
                      <p className="text-xs text-amber-900 bg-amber-50 border border-amber-300 rounded p-3">
                        Đơn vị đang ở trạng thái <strong>Dự thảo (DRAFT)</strong> và chưa gửi nộp lên Phòng TCCB. Sau khi đơn vị nộp, Phòng TCCB có thể xem ghi chú, trả về hoặc phê duyệt chính thức.
                      </p>
                    ) : isUnitApproved ? (
                      <div className="text-xs text-slate-700 bg-white rounded border border-slate-300 p-3">
                        <p className="font-semibold text-slate-900 mb-1">Hồ sơ đã được phê duyệt chính thức (Read-only):</p>
                        <p className="whitespace-pre-wrap">{evalDetailData?.summary?.hrNote || 'Không có ghi chú bổ sung.'}</p>
                      </div>
                    ) : (
                      <>
                        <textarea
                          rows={3}
                          value={hrEvalNoteInput}
                          onChange={(e) => setHrEvalNoteInput(e.target.value)}
                          placeholder={board ? 'Nêu rõ lý do và yêu cầu chỉnh sửa nếu trả về đơn vị...' : 'Nhập ghi chú góp ý (nếu giữ trạng thái Chờ duyệt) hoặc nêu rõ lý do + yêu cầu chỉnh sửa (nếu bấm Trả về đơn vị)...'}
                          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs sm:text-[13px] text-slate-800 focus:border-[#1e40af] focus:ring-1 focus:ring-[#1e40af] outline-none"
                        />
                        <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                          <p className="text-[11px] text-slate-500">
                            {board ? '* "Trả về đơn vị" mở khóa để đơn vị sửa và nộp lại.' : '* "Lưu ghi chú" giữ trạng thái chờ; "Trả về đơn vị" mở khóa để đơn vị sửa và nộp lại.'}
                          </p>
                          <div className="flex items-center gap-2 flex-wrap">
                            {!board && (
                            <button
                              type="button"
                              onClick={handleSaveHrEvalNote}
                              disabled={savingEvalNote || rejectingUnit}
                              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition disabled:opacity-50"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-[#1e40af]" />
                              <span>{savingEvalNote ? 'Đang lưu...' : 'Lưu ghi chú TCCB'}</span>
                            </button>
                            )}

                            {isUnitSubmitted && (
                              <>
                                <button
                                  type="button"
                                  onClick={handleRejectUnit}
                                  disabled={rejectingUnit || savingEvalNote}
                                  className="inline-flex items-center gap-1.5 rounded-md bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 transition disabled:opacity-50"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>{rejectingUnit ? 'Đang trả về...' : 'Trả về đơn vị'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleApproveUnit(evalDetailUnit.unitId)}
                                  disabled={evalDetailUnit.isExceedingLimit || approvingUnitId === evalDetailUnit.unitId}
                                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1e40af] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1e3a8a] transition disabled:opacity-50"
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  <span>{approvingUnitId === evalDetailUnit.unitId ? 'Đang duyệt...' : board ? 'Phê duyệt' : 'Thẩm định đạt'}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
