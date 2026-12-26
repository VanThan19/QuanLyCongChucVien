import {
  useState,
  useEffect,
  useMemo,
  useCallback,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  RefreshCw,
  Download,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { staffCategoryLabel } from '@/shared/data/staffCategory'
import StatsBar from '@/shared/components/StatsBar'
import { csvCell } from '@/shared/utils/csv'
import StaffRecordModal from '@/roles/unit-manager/components/StaffRecordModal'
import StaffFilesModal from '@/shared/components/StaffFilesModal'
import {
  fetchEmployees,
  fetchUnits,
  fetchProfileRequests,
  reviewProfileRequest,
  createEmployeeProfile,
  updateEmployeeProfile,
  deleteEmployeeProfile,
  restoreEmployeeProfile,
  submitEmployeeProfile,
  approveEmployeeProfile,
  rejectEmployeeProfile,
} from '@/roles/hr-manager/api/hrManagerApi'
import { exportStaffList } from '@/roles/hr-manager/utils/exportStaffList'
import {
  fetchUpcomingPayRises,
  createSalaryRecord,
  updateSalaryRecord,
  deleteSalaryRecord,
  fetchSalaryHistories,
} from '@/shared/api/salaryApi'
import ContractsTab from '../components/ContractsTab'
import DisciplineRewardsTab from '../components/DisciplineRewardsTab'
import AuditTrailTab from '../components/AuditTrailTab'
import { confirmDialog } from '@/shared/utils/confirmDialog'
import {
  matchesQuickFilter,
  PAY_RISE_TYPE_NOTES,
  TAB_TITLES,
  EMPTY_STAFF_FORM,
  fallbackRankCode,
  buildEmployeePayload,
} from '@/roles/hr-officer/utils/officerHelpers'
import DirectoryTab from '@/roles/hr-officer/components/DirectoryTab'
import VerificationTab from '@/roles/hr-officer/components/VerificationTab'
import SalaryTab from '@/roles/hr-officer/components/SalaryTab'
import PayRiseFormModal from '@/roles/hr-officer/components/PayRiseFormModal'
import SalaryHistoryModal from '@/roles/hr-officer/components/SalaryHistoryModal'
import RequestReviewModal from '@/roles/hr-officer/components/RequestReviewModal'
import StaffFormModal from '@/roles/hr-officer/components/StaffFormModal'

export default function HrOfficerHome({ basePath = '/hr-officer', showVerification = true }) {
  const { user, token } = useAuth()
  const isOwnRecord = (employeeId) => employeeId != null && employeeId === user?.employeeId
  const location = useLocation()
  const navigate = useNavigate()

  // Tabs: DIRECTORY, VERIFICATION, SALARY
  const [activeTab, setActiveTab] = useState('DIRECTORY')

  const handleTabChange = (tabKey, hashKey) => {
    setActiveTab(tabKey)
    navigate(`${basePath}${hashKey}`, { replace: true })
  }

  useEffect(() => {
    const hash = location.hash
    if (showVerification && (hash === '#verification' || hash === '#requests')) setActiveTab('VERIFICATION')
    else if (hash === '#salary') setActiveTab('SALARY')
    else if (hash === '#contracts') setActiveTab('CONTRACTS')
    else if (hash === '#discipline-rewards') setActiveTab('DISCIPLINE_REWARDS')
    else if (hash === '#audit-trail') setActiveTab('AUDIT_LOGS')
    else setActiveTab('DIRECTORY')
  }, [location.hash, showVerification])

  // Toast
  const [toastMessage, setToastMessage] = useState(null)
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage({ message, type })
    setTimeout(() => setToastMessage(null), type === 'error' ? 7000 : 3500)
  }, [])

  // ================= 1. DANH MỤC 10 ĐƠN VỊ =================
  const [units, setUnits] = useState([])
  useEffect(() => {
    fetchUnits(token)
      .then((res) => setUnits(Array.isArray(res) ? res : []))
      .catch((err) => console.error('Lỗi nạp danh mục đơn vị:', err))
  }, [token])

  // ================= 2. TAB 1: DANH BẠ CÁN BỘ TOÀN CƠ QUAN =================
  const [employees, setEmployees] = useState([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [employeesError, setEmployeesError] = useState('')
  const [exportingStaff, setExportingStaff] = useState(false)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('')
  // Trang "Việc cần xử lý" mở thẳng danh bạ đã lọc theo trạng thái
  const [selectedProfileStatus, setSelectedProfileStatus] = useState(
    () => new URLSearchParams(window.location.search).get('status') || '',
  )
  const [quickFilter, setQuickFilter] = useState('ALL') // ALL, CONG_CHUC, VIEN_CHUC, CHUA_PHAN_LOAI, GIANG_VIEN, CHUYEN_VIEN, NU, NAM, DANG_VIEN

  // Modal Xem 2C / Thêm / Sửa / Xóa / Duyệt Hồ Sơ Cán Bộ
  const [selectedStaffFor2C, setSelectedStaffFor2C] = useState(null)
  const [filesStaff, setFilesStaff] = useState(null)
  const [showStaffFormModal, setShowStaffFormModal] = useState(false)
  const [editingStaff, setEditingStaff] = useState(null)
  const [submittingStaffForm, setSubmittingStaffForm] = useState(false)
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF_FORM)
  const [deleteTargetStaff, setDeleteTargetStaff] = useState(null)
  const [deletingStaff, setDeletingStaff] = useState(false)
  const [rejectTargetStaff, setRejectTargetStaff] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [processingProfileActionId, setProcessingProfileActionId] = useState(null)

  // Module 1: Quản lý Quá trình Lương & Báo động nâng lương
  const [payRiseWarnings, setPayRiseWarnings] = useState([])
  const [loadingPayRises, setLoadingPayRises] = useState(false)
  const [payRisesError, setPayRisesError] = useState('')
  const [salaryKeyword, setSalaryKeyword] = useState('')
  const [salaryUnitFilter, setSalaryUnitFilter] = useState('')
  const [salaryStatusFilter, setSalaryStatusFilter] = useState('ALL')
  const [salaryPage, setSalaryPage] = useState(0)
  const [salarySize, setSalarySize] = useState(15)
  const [selectedEmpForSalary, setSelectedEmpForSalary] = useState(null)
  const [salaryHistoriesList, setSalaryHistoriesList] = useState([])
  const [loadingHistories, setLoadingHistories] = useState(false)
  const [historiesError, setHistoriesError] = useState('')
  const [deletingSalaryId, setDeletingSalaryId] = useState(null)
  const [showSalaryHistoryModal, setShowSalaryHistoryModal] = useState(false)
  const [showNewPayRiseModal, setShowNewPayRiseModal] = useState(false)
  const [editingSalaryId, setEditingSalaryId] = useState(null)
  const [submittingPayRise, setSubmittingPayRise] = useState(false)
  const [newPayRiseForm, setNewPayRiseForm] = useState({
    employeeId: null,
    employeeName: '',
    payRiseType: 'REGULAR',
    monthYear: new Date().toISOString().slice(0, 7) + '-01',
    rankCode: 'V.07.01.03',
    grade: 'Bậc 2',
    coefficient: '2.67',
    allowanceCoefficient: '0',
    decisionNumber: '',
    decisionDate: new Date().toISOString().slice(0, 10),
    notes: PAY_RISE_TYPE_NOTES.REGULAR,
  })

  const loadEmployees = useCallback(async () => {
    try {
      setLoadingEmployees(true)
      const res = await fetchEmployees(
        {
          keyword,
          unitId: selectedUnitFilter,
          profileStatus: selectedProfileStatus,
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
      setEmployeesError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoadingEmployees(false)
    }
  }, [keyword, selectedUnitFilter, selectedProfileStatus, page, size, token])

  const loadPayRises = useCallback(async () => {
    setLoadingPayRises(true)
    try {
      const data = await fetchUpcomingPayRises(12, token)
      setPayRiseWarnings(data || [])
      setPayRisesError('')
    } catch (err) {
      console.error('Lỗi tải danh sách nâng lương:', err)
      setPayRiseWarnings([])
      setPayRisesError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoadingPayRises(false)
    }
  }, [token])

  useEffect(() => {
    loadEmployees()
  }, [loadEmployees])

  useEffect(() => {
    if (activeTab === 'SALARY') {
      loadPayRises()
    }
  }, [activeTab, loadPayRises])

  const filteredPayRises = useMemo(() => {
    const q = salaryKeyword.trim().toLowerCase()
    return payRiseWarnings.filter((item) => {
      if (salaryUnitFilter && String(item.unitId) !== String(salaryUnitFilter)) {
        return false
      }
      if (salaryStatusFilter === 'DUE_NOW' && item.daysRemaining > 0) return false
      if (salaryStatusFilter === 'UPCOMING_30' && !(item.daysRemaining > 0 && item.daysRemaining <= 30)) return false
      if (salaryStatusFilter === 'UPCOMING_90' && !(item.daysRemaining > 30 && item.daysRemaining <= 90)) return false
      if (salaryStatusFilter === 'DISCIPLINED' && !item.hasActiveDiscipline) return false
      if (salaryStatusFilter === 'AT_MAX_GRADE' && !item.atMaxGrade) return false

      if (q) {
        const hay = `${item.fullName || ''} ${item.employeeCode || ''} ${item.rankCode || ''} ${item.rankName || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [payRiseWarnings, salaryKeyword, salaryUnitFilter, salaryStatusFilter])

  const salaryTotalPages = Math.max(1, Math.ceil(filteredPayRises.length / salarySize))
  const paginatedPayRises = useMemo(() => {
    const safePage = Math.min(salaryPage, salaryTotalPages - 1)
    const start = safePage * salarySize
    return filteredPayRises.slice(start, start + salarySize)
  }, [filteredPayRises, salaryPage, salarySize, salaryTotalPages])

  const refreshSalaryHistoryList = useCallback(async (employeeId) => {
    if (!employeeId) return
    setLoadingHistories(true)
    try {
      const res = await fetchSalaryHistories(employeeId, token)
      setSalaryHistoriesList(res || [])
      setHistoriesError('')
    } catch (err) {
      setSalaryHistoriesList([])
      setHistoriesError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoadingHistories(false)
    }
  }, [token])

  const handleOpenHistoryModal = async (emp) => {
    setSelectedEmpForSalary(emp)
    setShowSalaryHistoryModal(true)
    refreshSalaryHistoryList(emp.employeeId)
  }

  const handleOpenNewPayRiseModal = (item) => {
    const isMax = Boolean(item.atMaxGrade)
    const defaultType = isMax ? 'SENIORITY_OVER_GRADE' : 'REGULAR'
    setEditingSalaryId(null)
    setNewPayRiseForm({
      employeeId: item.employeeId,
      employeeName: item.fullName,
      payRiseType: defaultType,
      // Bậc mới được hưởng từ ngày đủ điều kiện, không phải từ tháng ký quyết định
      monthYear: item.nextPayRiseDate || new Date().toISOString().slice(0, 7) + '-01',
      rankCode: item.rankCode || fallbackRankCode(item.staffCategory),
      grade: isMax ? (item.currentGrade || 'Bậc cuối') : (item.suggestedNextGrade || 'Bậc tiếp theo'),
      coefficient: String(item.suggestedNextCoeff ?? item.currentCoefficient ?? '2.34'),
      allowanceCoefficient: item.allowanceCoefficient != null ? String(item.allowanceCoefficient) : '0',
      decisionNumber: '',
      decisionDate: new Date().toISOString().slice(0, 10),
      notes: isMax
        ? PAY_RISE_TYPE_NOTES.SENIORITY_OVER_GRADE
        : `Nâng bậc lương định kỳ chu kỳ ${item.cycleYears || 3} năm theo NĐ 204/2004/NĐ-CP`,
    })
    setShowNewPayRiseModal(true)
  }

  const handleOpenAddCurrentSalaryModal = () => {
    if (!selectedEmpForSalary) return
    const latest = salaryHistoriesList[0]
    setEditingSalaryId(null)
    setNewPayRiseForm({
      employeeId: selectedEmpForSalary.employeeId,
      employeeName: selectedEmpForSalary.fullName,
      payRiseType: 'SYNC_CURRENT',
      monthYear: new Date().toISOString().slice(0, 7) + '-01',
      rankCode: latest?.rankCode || selectedEmpForSalary.rankCode || fallbackRankCode(selectedEmpForSalary.staffCategory),
      grade: latest?.grade || selectedEmpForSalary.currentGrade || 'Bậc 1',
      coefficient: String(latest?.coefficient ?? selectedEmpForSalary.currentCoefficient ?? '2.34'),
      allowanceCoefficient: latest?.allowanceCoefficient != null ? String(latest.allowanceCoefficient) : '0',
      decisionNumber: '',
      decisionDate: new Date().toISOString().slice(0, 10),
      notes: PAY_RISE_TYPE_NOTES.SYNC_CURRENT,
    })
    setShowNewPayRiseModal(true)
  }

  const handleOpenEditSalaryModal = (sal) => {
    if (!selectedEmpForSalary) return
    setEditingSalaryId(sal.salaryHistoryId)
    setNewPayRiseForm({
      employeeId: sal.employeeId || selectedEmpForSalary.employeeId,
      employeeName: selectedEmpForSalary.fullName,
      payRiseType: 'SYNC_CURRENT',
      monthYear: sal.monthYear ? String(sal.monthYear).slice(0, 10) : new Date().toISOString().slice(0, 7) + '-01',
      rankCode: sal.rankCode || selectedEmpForSalary.rankCode || fallbackRankCode(selectedEmpForSalary.staffCategory),
      grade: sal.grade || 'Bậc 1',
      coefficient: sal.coefficient != null ? String(sal.coefficient) : '2.34',
      allowanceCoefficient: sal.allowanceCoefficient != null ? String(sal.allowanceCoefficient) : '0',
      decisionNumber: sal.decisionNumber || '',
      decisionDate: sal.decisionDate ? String(sal.decisionDate).slice(0, 10) : new Date().toISOString().slice(0, 10),
      notes: sal.notes || '',
    })
    setShowNewPayRiseModal(true)
  }

  const handleSubmitNewPayRise = async (e) => {
    e.preventDefault()
    setSubmittingPayRise(true)
    const payload = {
      employeeId: newPayRiseForm.employeeId,
      monthYear: newPayRiseForm.monthYear,
      rankCode: newPayRiseForm.rankCode,
      grade: newPayRiseForm.grade,
      coefficient: Number(newPayRiseForm.coefficient),
      allowanceCoefficient: newPayRiseForm.allowanceCoefficient !== '' ? Number(newPayRiseForm.allowanceCoefficient) : null,
      decisionNumber: newPayRiseForm.decisionNumber.trim(),
      decisionDate: newPayRiseForm.decisionDate,
      notes: newPayRiseForm.notes,
    }
    try {
      if (editingSalaryId) {
        await updateSalaryRecord(editingSalaryId, payload, token)
        showToast(`Đã cập nhật mốc lương ${newPayRiseForm.grade} cho ${newPayRiseForm.employeeName}!`, 'success')
      } else {
        await createSalaryRecord(payload, token)
        showToast(`Đã lưu quyết định ${newPayRiseForm.grade} cho ${newPayRiseForm.employeeName} thành công!`, 'success')
      }
      setShowNewPayRiseModal(false)
      setEditingSalaryId(null)
      if (showSalaryHistoryModal && selectedEmpForSalary?.employeeId) {
        refreshSalaryHistoryList(selectedEmpForSalary.employeeId)
      }
      loadPayRises()
      // Mốc lương mới nhất có thể đổi ngạch trên hồ sơ
      loadEmployees()
    } catch (err) {
      showToast(err?.message || 'Lỗi khi lưu quyết định lương', 'error')
    } finally {
      setSubmittingPayRise(false)
    }
  }

  const handleDeleteSalaryHistory = async (sal) => {
    if (!sal?.salaryHistoryId) return
    if (!(await confirmDialog(`Bạn chắc chắn muốn xóa mốc lương "${sal.grade} (HS ${sal.coefficient})"?`, { danger: true }))) return
    setDeletingSalaryId(sal.salaryHistoryId)
    try {
      await deleteSalaryRecord(sal.salaryHistoryId, token)
      showToast('Đã xóa bản ghi lương thành công!', 'success')
      if (selectedEmpForSalary?.employeeId) {
        refreshSalaryHistoryList(selectedEmpForSalary.employeeId)
      }
      loadPayRises()
      loadEmployees()
    } catch (err) {
      showToast(err?.message || 'Không thể xóa bản ghi lương', 'error')
    } finally {
      setDeletingSalaryId(null)
    }
  }

  const handleOpenCreateStaffModal = () => {
    setEditingStaff(null)
    setStaffForm({ ...EMPTY_STAFF_FORM, unitId: selectedUnitFilter ? String(selectedUnitFilter) : '' })
    setShowStaffFormModal(true)
  }

  const handleOpenEditStaffModal = (emp) => {
    setEditingStaff(emp)
    setStaffForm({
      unitId: emp.unitId ? String(emp.unitId) : '',
      employeeCode: emp.employeeCode || '',
      birthName: emp.birthName || '',
      gender: emp.gender || '',
      dateOfBirth: emp.dateOfBirth ? String(emp.dateOfBirth).slice(0, 10) : '',
      birthPlace: emp.birthPlace || '',
      hometown: emp.hometown || '',
      permanentAddress: emp.permanentAddress || '',
      identityNumber: emp.identityNumber || '',
      currentPosition: emp.currentPosition || '',
      staffCategory: emp.staffCategory || '',
      civilServiceRank: emp.civilServiceRank || '',
      rankCode: emp.rankCode || '',
      highestQualification: emp.highestQualification || '',
      mainDuty: emp.mainDuty || '',
      recruitmentDate: emp.recruitmentDate ? String(emp.recruitmentDate).slice(0, 10) : '',
      partyJoinDate: emp.partyJoinDate ? String(emp.partyJoinDate).slice(0, 10) : '',
      agencyAssessment: emp.agencyAssessment || '',
    })
    setShowStaffFormModal(true)
  }

  /** Mã cán bộ thuộc hồ sơ đã xóa thì hỏi khôi phục, trả về true khi đã khôi phục. */
  const offerRestore = async (err) => {
    if (err?.status !== 409 || !err.message.includes('hồ sơ đã xóa')) return false
    if (!(await confirmDialog(`${err.message}. Khôi phục hồ sơ cũ này? Hồ sơ sẽ về bản nháp, thông tin vừa nhập không được lưu.`))) return false
    const restored = await restoreEmployeeProfile(staffForm.employeeCode.trim(), token)
    showToast(`Đã khôi phục hồ sơ ${restored.birthName} (${restored.employeeCode}).`)
    return true
  }

  const handleSubmitStaffForm = async (e) => {
    e.preventDefault()
    if (!staffForm.employeeCode.trim() || !staffForm.birthName.trim() || !staffForm.unitId) {
      showToast('Vui lòng nhập đầy đủ Đơn vị, Mã cán bộ và Họ tên', 'error')
      return
    }
    setSubmittingStaffForm(true)
    try {
      const payload = buildEmployeePayload(staffForm, editingStaff)
      if (editingStaff?.employeeId) {
        await updateEmployeeProfile(editingStaff.employeeId, payload, token)
        showToast(`Đã cập nhật hồ sơ cán bộ ${staffForm.birthName}!`)
      } else {
        try {
          await createEmployeeProfile(payload, token)
          showToast(`Đã lập bản nháp hồ sơ ${staffForm.birthName}. Đủ thông tin thì bấm Nộp thẩm tra.`)
        } catch (err) {
          if (!(await offerRestore(err))) throw err
        }
      }
      setShowStaffFormModal(false)
      setEditingStaff(null)
      loadEmployees()
    } catch (err) {
      showToast(err?.message || 'Không thể lưu hồ sơ cán bộ', 'error')
      // Hồ sơ vừa bị người khác sửa: tải lại để lần mở form sau có nội dung mới
      if (editingStaff && err?.status === 409) loadEmployees()
    } finally {
      setSubmittingStaffForm(false)
    }
  }

  const handleConfirmDeleteStaff = async () => {
    if (!deleteTargetStaff?.employeeId) return
    setDeletingStaff(true)
    try {
      await deleteEmployeeProfile(deleteTargetStaff.employeeId, token)
      showToast(`Đã xóa mềm hồ sơ cán bộ ${deleteTargetStaff.birthName}!`)
      setDeleteTargetStaff(null)
      loadEmployees()
    } catch (err) {
      showToast(err?.message || 'Không thể xóa hồ sơ cán bộ', 'error')
    } finally {
      setDeletingStaff(false)
    }
  }

  const handleSubmitProfile2C = async (emp) => {
    if (!emp?.employeeId) return
    if (!(await confirmDialog(`Nộp hồ sơ của ${emp.birthName} (${emp.employeeCode}) để thẩm tra? Người khác của Phòng TCCB sẽ duyệt.`))) return
    setProcessingProfileActionId(emp.employeeId)
    try {
      await submitEmployeeProfile(emp.employeeId, token)
      showToast(`Đã nộp hồ sơ ${emp.birthName}, đang chờ duyệt.`)
      loadEmployees()
    } catch (err) {
      showToast(err?.message || 'Không thể nộp hồ sơ', 'error')
    } finally {
      setProcessingProfileActionId(null)
    }
  }

  const handleApproveProfile2C = async (emp) => {
    if (!emp?.employeeId) return
    if (!(await confirmDialog(`Phê duyệt chính thức hồ sơ 2C của cán bộ ${emp.birthName} (${emp.employeeCode})?`))) return
    setProcessingProfileActionId(emp.employeeId)
    try {
      await approveEmployeeProfile(emp.employeeId, token)
      showToast(`Đã phê duyệt chuẩn hóa hồ sơ ${emp.birthName}!`)
      loadEmployees()
    } catch (err) {
      showToast(err?.message || 'Không thể phê duyệt hồ sơ', 'error')
    } finally {
      setProcessingProfileActionId(null)
    }
  }

  const handleConfirmRejectProfile2C = async (e) => {
    e.preventDefault()
    if (!rejectTargetStaff?.employeeId) return
    setProcessingProfileActionId(rejectTargetStaff.employeeId)
    try {
      await rejectEmployeeProfile(rejectTargetStaff.employeeId, rejectReason, token)
      showToast(`Đã trả lại hồ sơ ${rejectTargetStaff.birthName} để bổ sung!`)
      setRejectTargetStaff(null)
      setRejectReason('')
      loadEmployees()
    } catch (err) {
      showToast(err?.message || 'Không thể từ chối hồ sơ', 'error')
    } finally {
      setProcessingProfileActionId(null)
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setKeyword(searchInput.trim())
    setPage(0)
  }

  // Lọc client cho quick filter chips
  const filteredEmployees = useMemo(
    () => employees.filter((emp) => matchesQuickFilter(emp, quickFilter)),
    [employees, quickFilter],
  )

  // Thống kê nhanh
  const stats = useMemo(() => {
    const total = totalElements || employees.length
    const femaleCount = employees.filter(e => e.gender === 'Nữ').length
    const doctorMasterCount = employees.filter(e => 
      (e.highestQualification || '').includes('Thạc sĩ') || 
      (e.highestQualification || '').includes('Tiến sĩ')
    ).length

    return {
      total,
      femalePercent: total > 0 ? Math.round((femaleCount / (employees.length || 1)) * 100) : 0,
      highDegreePercent: total > 0 ? Math.round((doctorMasterCount / (employees.length || 1)) * 100) : 0,
    }
  }, [employees, totalElements])

  // ================= 3. TAB 2: THẨM TRA YÊU CẦU BỔ SUNG LÝ LỊCH =================
  const [requests, setRequests] = useState([])
  const [loadingRequests, setLoadingRequests] = useState(false)
  const [requestsError, setRequestsError] = useState('')
  const [requestStatusFilter, setRequestStatusFilter] = useState('ALL')
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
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
    if (showVerification) loadRequests()
  }, [loadRequests, showVerification])

  const pendingRequestsCount = useMemo(() => {
    return requests.filter(r => r.requestStatus === 'PENDING').length
  }, [requests])

  const handleOpenReview = (req, action) => {
    setSelectedRequest(req)
    setReviewAction(action)
    setReviewNote(action === 'APPROVED' ? 'Chuyên viên TCCB đã thẩm tra hồ sơ giấy hợp lệ, đồng ý phê duyệt.' : '')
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
      showToast(`Đã ${reviewAction === 'APPROVED' ? 'thẩm định phê duyệt' : 'từ chối'} yêu cầu thành công`)
      setReviewModalOpen(false)
      loadRequests()
    } catch (err) {
      showToast(err?.message || 'Có lỗi khi thẩm định yêu cầu', 'error')
    } finally {
      setSubmittingReview(false)
    }
  }

  // ================= 4. XUẤT EXCEL DANH BẠ =================
  // Tab Danh bạ xuất theo bộ lọc đang chọn, tab khác xuất toàn cơ quan
  const handleExportStaffList = async () => {
    const byFilter = activeTab === 'DIRECTORY'
    setExportingStaff(true)
    try {
      const count = await exportStaffList({
        filters: byFilter ? { keyword, unitId: selectedUnitFilter, profileStatus: selectedProfileStatus } : {},
        match: (emp) => !byFilter || matchesQuickFilter(emp, quickFilter),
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

  const handleExportPayRises = () => {
    if (!filteredPayRises || filteredPayRises.length === 0) {
      showToast('Không có dữ liệu nâng bậc lương để xuất', 'error')
      return
    }
    const headers = [
      'STT', 'Mã CB', 'Họ và tên', 'Đơn vị', 'Loại cán bộ', 'Mã ngạch', 'Tên ngạch',
      'Chu kỳ (năm)', 'Bậc hiện tại', 'Hệ số hiện tại', 'Ngày hưởng',
      'Đến hạn dự kiến', 'Trạng thái', 'Dự kiến nâng', 'Ghi chú kỷ luật'
    ]
    const rows = filteredPayRises.map((item, idx) => [
      idx + 1,
      csvCell(item.employeeCode || ''),
      csvCell(item.fullName || ''),
      csvCell(item.unitName || ''),
      csvCell(staffCategoryLabel(item.staffCategory)),
      csvCell(item.rankCode || ''),
      csvCell(item.rankName || ''),
      item.cycleYears || 3,
      csvCell(item.currentGrade || ''),
      item.currentCoefficient ?? '',
      csvCell(item.currentEffectiveDate || ''),
      csvCell(item.nextPayRiseDate || ''),
      csvCell(item.warningLabel || ''),
      csvCell(`${item.suggestedNextGrade || ''} (${item.suggestedNextCoeff ?? ''})`),
      csvCell(item.hasActiveDiscipline ? item.disciplineNote : ''),
    ])
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Ke_Hoach_Nang_Bac_Luong_${new Date().getFullYear()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast(`Đã xuất danh sách ${filteredPayRises.length} cán bộ xét nâng lương thành công!`)
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-gray-800 antialiased">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-5 z-[60] flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2.5 shadow-md">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-blue-700" />
          )}
          <span className="text-[13px] font-medium text-gray-800">{toastMessage.message}</span>
        </div>
      )}

      {/* ==================== 1. TIÊU ĐỀ NGHIỆP VỤ GỌN ==================== */}
      <EnterpriseHeader
        title={TAB_TITLES[activeTab]}
        actions={
          <>
            <button
              onClick={handleExportStaffList}
              disabled={exportingStaff}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-gray-600" />
              <span>{exportingStaff ? 'Đang xuất...' : 'Xuất Excel'}</span>
            </button>

            <button
              onClick={() => {
                loadEmployees()
                if (activeTab === 'VERIFICATION') loadRequests()
              if (activeTab === 'SALARY') loadPayRises()
              }}
              title="Làm mới dữ liệu"
              className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${(loadingEmployees || loadingRequests) ? 'animate-spin text-blue-700' : 'text-gray-600'}`} />
              <span>Làm mới</span>
            </button>
          </>
        }
      />

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-2 space-y-1.5">

        {/* ==================== 2. THANH THỐNG KÊ INLINE ==================== */}
        <StatsBar
          unknown={Boolean(employeesError)}
          items={[
            { label: 'Tổng cán bộ', value: totalElements, boldValue: true },
            { label: 'Cơ cấu', value: 10, suffix: 'đơn vị trực thuộc' },
            { label: 'Sau đại học', value: `${stats.highDegreePercent}%` },
          ]}
          rightSlot={showVerification ? (
            <button
              type="button"
              onClick={() => handleTabChange('VERIFICATION', '#verification')}
              className="inline-flex items-center gap-1.5 text-xs hover:underline"
            >
              <span className="text-gray-500">Đề nghị bổ sung chờ duyệt:</span>
              <span className={`font-bold tabular-nums ${pendingRequestsCount > 0 ? 'text-rose-700' : 'text-gray-900'}`}>
                {requestsError ? '—' : pendingRequestsCount}
              </span>
              <span className="text-blue-700 font-medium">Kiểm tra →</span>
            </button>
          ) : null}
        />

        {/* ==================== 4. NỘI DUNG TỪNG TAB ==================== */}

        {/* TAB 1: DANH BẠ CÁN BỘ TOÀN CƠ QUAN */}
        {activeTab === 'DIRECTORY' && (
          <DirectoryTab
            handleSearchSubmit={handleSearchSubmit}
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            selectedUnitFilter={selectedUnitFilter}
            setSelectedUnitFilter={setSelectedUnitFilter}
            setPage={setPage}
            units={units}
            selectedProfileStatus={selectedProfileStatus}
            setSelectedProfileStatus={setSelectedProfileStatus}
            size={size}
            setSize={setSize}
            handleOpenCreateStaffModal={handleOpenCreateStaffModal}
            setQuickFilter={setQuickFilter}
            quickFilter={quickFilter}
            loadingEmployees={loadingEmployees}
            employeesError={employeesError}
            filteredEmployees={filteredEmployees}
            page={page}
            processingProfileActionId={processingProfileActionId}
            isOwnRecord={isOwnRecord}
            setSelectedStaffFor2C={setSelectedStaffFor2C}
            handleOpenEditStaffModal={handleOpenEditStaffModal}
            handleApproveProfile2C={handleApproveProfile2C}
            setRejectTargetStaff={setRejectTargetStaff}
            setRejectReason={setRejectReason}
            setFilesStaff={setFilesStaff}
            handleOpenHistoryModal={handleOpenHistoryModal}
            handleSubmitProfile2C={handleSubmitProfile2C}
            setDeleteTargetStaff={setDeleteTargetStaff}
            employees={employees}
            totalElements={totalElements}
            totalPages={totalPages}
          />
        )}

        {/* TAB 2: RÀ SOÁT & THẨM ĐỊNH LÝ LỊCH */}
        {activeTab === 'VERIFICATION' && (
          <VerificationTab
            setRequestStatusFilter={setRequestStatusFilter}
            requestStatusFilter={requestStatusFilter}
            requests={requests}
            loadingRequests={loadingRequests}
            requestsError={requestsError}
            handleOpenReview={handleOpenReview}
          />
        )}

        {/* TAB 3: KẾ HOẠCH & CẢNH BÁO NÂNG BẬC LƯƠNG ĐỊNH KỲ */}
        {activeTab === 'SALARY' && (
          <SalaryTab
            handleExportPayRises={handleExportPayRises}
            loadingPayRises={loadingPayRises}
            filteredPayRises={filteredPayRises}
            payRisesError={payRisesError}
            payRiseWarnings={payRiseWarnings}
            salaryKeyword={salaryKeyword}
            setSalaryKeyword={setSalaryKeyword}
            setSalaryPage={setSalaryPage}
            salaryUnitFilter={salaryUnitFilter}
            setSalaryUnitFilter={setSalaryUnitFilter}
            units={units}
            salaryStatusFilter={salaryStatusFilter}
            setSalaryStatusFilter={setSalaryStatusFilter}
            paginatedPayRises={paginatedPayRises}
            salaryPage={salaryPage}
            salarySize={salarySize}
            isOwnRecord={isOwnRecord}
            handleOpenNewPayRiseModal={handleOpenNewPayRiseModal}
            handleOpenHistoryModal={handleOpenHistoryModal}
            setSalarySize={setSalarySize}
            salaryTotalPages={salaryTotalPages}
          />
        )}

        {/* TAB 4: HỢP ĐỒNG LAO ĐỘNG & CẢNH BÁO HẾT HẠN */}
        {activeTab === 'CONTRACTS' && (
          <ContractsTab token={token} showToast={showToast} units={units} />
        )}

        {/* TAB 5: KHEN THƯỞNG - KỶ LUẬT & RÀNG BUỘC PHÁP LÝ */}
        {activeTab === 'DISCIPLINE_REWARDS' && (
          <DisciplineRewardsTab token={token} showToast={showToast} units={units} />
        )}

        {/* TAB 6: NHẬT KÝ LƯU VẾT THAY ĐỔI HỒ SƠ (AUDIT TRAIL) */}
        {activeTab === 'AUDIT_LOGS' && (
          <AuditTrailTab token={token} />
        )}
      </div>

      {/* MODAL LẬP / SỬA QUYẾT ĐỊNH NÂNG BẬC LƯƠNG */}
      {showNewPayRiseModal && (
        <PayRiseFormModal
          editingSalaryId={editingSalaryId}
          setShowNewPayRiseModal={setShowNewPayRiseModal}
          setEditingSalaryId={setEditingSalaryId}
          handleSubmitNewPayRise={handleSubmitNewPayRise}
          newPayRiseForm={newPayRiseForm}
          setNewPayRiseForm={setNewPayRiseForm}
          submittingPayRise={submittingPayRise}
        />
      )}

      {/* MODAL XEM LỊCH SỬ CÁC BẬC LƯƠNG CỦA CÁN BỘ */}
      {showSalaryHistoryModal && (
        <SalaryHistoryModal
          selectedEmpForSalary={selectedEmpForSalary}
          isOwnRecord={isOwnRecord}
          handleOpenAddCurrentSalaryModal={handleOpenAddCurrentSalaryModal}
          setShowSalaryHistoryModal={setShowSalaryHistoryModal}
          loadingHistories={loadingHistories}
          historiesError={historiesError}
          salaryHistoriesList={salaryHistoriesList}
          handleOpenEditSalaryModal={handleOpenEditSalaryModal}
          deletingSalaryId={deletingSalaryId}
          handleDeleteSalaryHistory={handleDeleteSalaryHistory}
        />
      )}

      {/* MODAL THẨM TRA DUYỆT YÊU CẦU */}
      {reviewModalOpen && selectedRequest && (
        <RequestReviewModal
          reviewAction={reviewAction}
          setReviewModalOpen={setReviewModalOpen}
          selectedRequest={selectedRequest}
          reviewNote={reviewNote}
          setReviewNote={setReviewNote}
          submittingReview={submittingReview}
          handleConfirmReview={handleConfirmReview}
        />
      )}

      {filesStaff && <StaffFilesModal staff={filesStaff} onClose={() => setFilesStaff(null)} />}

      {/* MODAL XEM LÝ LỊCH CHUẨN 2C-BNV */}
      <StaffRecordModal
        isOpen={Boolean(selectedStaffFor2C)}
        onClose={() => setSelectedStaffFor2C(null)}
        staff={selectedStaffFor2C}
        staffList={filteredEmployees}
        onSelectStaff={(nextStaff) => setSelectedStaffFor2C(nextStaff)}
        unitName={units.find((unit) => unit.unitId === selectedStaffFor2C?.unitId)?.unitName || ''}
      />

      {/* MODAL THÊM / CHỈNH SỬA HỒ SƠ CÁN BỘ (TCCB) */}
      {showStaffFormModal && (
        <StaffFormModal
          editingStaff={editingStaff}
          setShowStaffFormModal={setShowStaffFormModal}
          setEditingStaff={setEditingStaff}
          handleSubmitStaffForm={handleSubmitStaffForm}
          staffForm={staffForm}
          setStaffForm={setStaffForm}
          units={units}
          submittingStaffForm={submittingStaffForm}
        />
      )}

      {/* MODAL TỪ CHỐI HỒ SƠ 2C THẨM TRA (PENDING -> REJECTED) */}
      {rejectTargetStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-md bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">Trả lại hồ sơ 2C để bổ sung</h3>
            <p className="mt-1 text-xs text-slate-600">
              Cán bộ: <strong>{rejectTargetStaff.birthName}</strong> ({rejectTargetStaff.employeeCode})
            </p>
            <form onSubmit={handleConfirmRejectProfile2C} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Lý do yêu cầu sửa / bổ sung</label>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Nêu rõ mục còn thiếu hoặc sai sót để cán bộ tự chỉnh sửa lại..."
                  className="w-full rounded-md border border-slate-200 p-2.5 text-xs focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTargetStaff(null)}
                  className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={processingProfileActionId === rejectTargetStaff.employeeId}
                  className="rounded-md bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  Xác nhận trả lại
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA MỀM HỒ SƠ */}
      {deleteTargetStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-md bg-white p-6 shadow-2xl border border-rose-200">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-rose-100 text-rose-700 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Xác nhận xóa mềm hồ sơ cán bộ</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {deleteTargetStaff.birthName} ({deleteTargetStaff.employeeCode})
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-600 leading-relaxed">
              Hồ sơ sẽ được đánh dấu xóa mềm khỏi danh bạ hoạt động. Nếu cán bộ chỉ chuyển đơn vị công tác, hãy sử dụng luồng <strong>Điều chuyển</strong> của Trưởng phòng TCCB thay vì xóa.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingStaff}
                onClick={() => setDeleteTargetStaff(null)}
                className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={deletingStaff}
                onClick={handleConfirmDeleteStaff}
                className="rounded-md bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingStaff ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
