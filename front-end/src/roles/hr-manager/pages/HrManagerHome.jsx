import { useState, useEffect, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import {
  CheckCircle2,
  AlertCircle,
  Calendar,
  Download,
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { currentYear } from '@/shared/data/evaluationYears'
import StaffRecordModal from '@/roles/unit-manager/components/StaffRecordModal'
import StaffFilesModal from '@/shared/components/StaffFilesModal'
import TransferEmployeeModal from '../components/TransferEmployeeModal'
import RetiringSoonModal from '../components/RetiringSoonModal'
import { exportStaffList } from '../utils/exportStaffList'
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
import { confirmDialog } from '@/shared/utils/confirmDialog'
import {
  LEADER_RATINGS,
  TAB_TITLES,
} from '@/roles/hr-manager/utils/managerHelpers'
import OverviewTab from '@/roles/hr-manager/components/OverviewTab'
import EmployeesTab from '@/roles/hr-manager/components/EmployeesTab'
import EvaluationsTab from '@/roles/hr-manager/components/EvaluationsTab'
import RequestsTab from '@/roles/hr-manager/components/RequestsTab'
import ReviewRequestModal from '@/roles/hr-manager/components/ReviewRequestModal'
import EvaluationDetailModal from '@/roles/hr-manager/components/EvaluationDetailModal'

export default function HrManagerHome({ board = false }) {
  const { token } = useAuth()
  const location = useLocation()

  // Tabs: OVERVIEW, EMPLOYEES, EVALUATIONS, REQUESTS
  const [activeTab, setActiveTab] = useState('OVERVIEW')
  const navigate = useNavigate()
  const goTab = (hash) => navigate(`${board ? '/board' : '/hr-manager'}${hash}`)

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
    if (unitApproved && !(await confirmDialog(`Đơn vị đã được duyệt nên kết quả "${label}" của ${item.fullName} có hiệu lực ngay và không sửa lại được. Tiếp tục?`))) {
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
    if (!(await confirmDialog(`Xác nhận ${board ? 'phê duyệt' : 'thẩm định'} TẤT CẢ các đơn vị hợp lệ?`))) {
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
    goTab('#employees')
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

  // 2. Xuất file Excel Báo cáo Tổng hợp Thi đua 10 đơn vị cấp cơ quan
  const handleExportEvaluationReport = () => {
    const unitList = evaluationData?.unitItems || evaluationData?.units || []
    if (unitList.length === 0) {
      showToast('Không có dữ liệu thi đua để xuất', 'error')
      return
    }
    const headers = [
      'STT',
      'Mã ĐV',
      'Tên đơn vị trực thuộc',
      'Trưởng đơn vị',
      'Tổng số cán bộ',
      'Đã hoàn thành đánh giá',
      'HTXSNV (Số lượng)',
      'Tỷ lệ HTXSNV (%)',
      'HTTNV',
      'HTNV',
      'KHTNV',
      'Kiểm soát trần (Max 20%)',
      'Trạng thái phê duyệt cấp cơ quan',
      'Ghi chú phòng TCCB'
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
        <div className="fixed top-16 right-5 z-50 flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 shadow-md duration-150">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#1e40af]" />
          )}
          <span className="text-[13px] font-medium text-slate-800">{toastMessage.message}</span>
        </div>
      )}

      <EnterpriseHeader
        title={board && activeTab === 'EVALUATIONS' ? 'Phê duyệt đánh giá' : TAB_TITLES[activeTab]}
        actions={
          <>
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
                <span className="px-1 rounded-[2px] text-xs font-bold bg-rose-700 text-white tabular-nums">
                  {dashboardStats.totalRetiringSoon}
                </span>
              )}
            </button>
            )}
          </>
        }
      />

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
            onClick={() => goTab('#requests')}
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

        {/* =========================================================================
            TAB 1: TỔNG QUAN 10 ĐƠN VỊ TRỰC THUỘC
           ========================================================================= */}
        {activeTab === 'OVERVIEW' && (
          <OverviewTab
            board={board}
            setRetiringModalOpen={setRetiringModalOpen}
            loadDashboardStats={loadDashboardStats}
            loadingStats={loadingStats}
            statsError={statsError}
            dashboardStats={dashboardStats}
            handleFilterByUnit={handleFilterByUnit}
          />
        )}

        {/* =========================================================================
            TAB 2: DANH BẠ CÁN BỘ & ĐIỀU CHUYỂN
           ========================================================================= */}
        {activeTab === 'EMPLOYEES' && (
          <EmployeesTab
            selectedUnitFilter={selectedUnitFilter}
            setSelectedUnitFilter={setSelectedUnitFilter}
            setPage={setPage}
            units={units}
            setKeyword={setKeyword}
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            totalElements={totalElements}
            board={board}
            setShowSeparated={setShowSeparated}
            loadingEmployees={loadingEmployees}
            employeesError={employeesError}
            employees={employees}
            setViewRecordStaff={setViewRecordStaff}
            setTransferringEmployee={setTransferringEmployee}
            setFilesStaff={setFilesStaff}
            setLeavingEmployee={setLeavingEmployee}
            totalPages={totalPages}
            page={page}
          />
        )}

        {/* =========================================================================
            TAB 3: HỘI ĐỒNG THI ĐUA CẤP CƠ QUAN (NGHỊ ĐỊNH 90/2020)
           ========================================================================= */}
        {activeTab === 'EVALUATIONS' && (
          <EvaluationsTab
            board={board}
            evaluationData={evaluationData}
            selectedYear={selectedYear}
            setSelectedYear={setSelectedYear}
            handleExportEvaluationReport={handleExportEvaluationReport}
            loadingEvaluations={loadingEvaluations}
            handleApproveAll={handleApproveAll}
            approvingAll={approvingAll}
            evaluationsError={evaluationsError}
            handleOpenUnitEvalDetail={handleOpenUnitEvalDetail}
            handleApproveUnit={handleApproveUnit}
            approvingUnitId={approvingUnitId}
          />
        )}

        {/* =========================================================================
            TAB 4: THẨM ĐỊNH YÊU CẦU BỔ SUNG LÝ LỊCH TOÀN CƠ QUAN
           ========================================================================= */}
        {activeTab === 'REQUESTS' && (
          <RequestsTab
            setRequestStatusFilter={setRequestStatusFilter}
            requestStatusFilter={requestStatusFilter}
            loadRequests={loadRequests}
            loadingRequests={loadingRequests}
            requestsError={requestsError}
            requests={requests}
            handleOpenReview={handleOpenReview}
          />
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
        <ReviewRequestModal
          reviewAction={reviewAction}
          setReviewModalOpen={setReviewModalOpen}
          selectedRequest={selectedRequest}
          reviewNote={reviewNote}
          setReviewNote={setReviewNote}
          submittingReview={submittingReview}
          handleConfirmReview={handleConfirmReview}
        />
      )}

      {/* 4. Modal Kế hoạch Cán bộ Cận Nghỉ hưu toàn cơ quan */}
      <RetiringSoonModal
        isOpen={retiringModalOpen}
        onClose={() => setRetiringModalOpen(false)}
        token={token}
      />

      {/* 5. Modal Xem Chi Tiết, Ghi Chú & Trả Về Bảng Thi Đua Đơn Vị (TCCB) */}
      {evalDetailModalOpen && evalDetailUnit && (
        <EvaluationDetailModal
          board={board}
          selectedYear={selectedYear}
          evalDetailUnit={evalDetailUnit}
          evalDetailData={evalDetailData}
          setEvalDetailModalOpen={setEvalDetailModalOpen}
          setEvalDetailFilter={setEvalDetailFilter}
          evalDetailFilter={evalDetailFilter}
          loadingEvalDetail={loadingEvalDetail}
          ratingLeaderId={ratingLeaderId}
          handleRateLeader={handleRateLeader}
          hrEvalNoteInput={hrEvalNoteInput}
          setHrEvalNoteInput={setHrEvalNoteInput}
          handleSaveHrEvalNote={handleSaveHrEvalNote}
          savingEvalNote={savingEvalNote}
          rejectingUnit={rejectingUnit}
          handleRejectUnit={handleRejectUnit}
          handleApproveUnit={handleApproveUnit}
          approvingUnitId={approvingUnitId}
        />
      )}
    </div>
  )
}
