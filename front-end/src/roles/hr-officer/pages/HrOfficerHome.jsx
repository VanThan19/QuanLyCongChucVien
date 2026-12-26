import { useState, useEffect, useMemo, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Users, Search, RefreshCw, FileText,
  FileCheck, Download, CheckCircle2,
  AlertCircle, Shield, Award, Calendar,
  ChevronLeft, ChevronRight, X,
  Plus, Edit3, Trash2, AlertTriangle, Eye, Check, Send, Paperclip
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import LoadError from '@/shared/components/LoadError'
import RequestedChangePreview from '@/shared/components/RequestedChangePreview'
import { STAFF_CATEGORIES, staffCategoryLabel } from '@/shared/data/staffCategory'
import StatsBar from '@/shared/components/StatsBar'
import { csvCell } from '@/shared/utils/csv'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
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

const getInitials = (fullName = '') => {
  if (!fullName) return 'CB'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

/** Lọc nhanh phía trình duyệt, API chưa có các bộ lọc này. */
const matchesQuickFilter = (emp, filter) => {
  const position = (emp.currentPosition || '').toLowerCase()
  switch (filter) {
    case 'CONG_CHUC':
    case 'VIEN_CHUC':
      return emp.staffCategory === filter
    case 'CHUA_PHAN_LOAI':
      return !emp.staffCategory
    case 'GIANG_VIEN':
      return position.includes('giảng viên')
    case 'CHUYEN_VIEN':
      return position.includes('chuyên viên')
    case 'NU':
      return emp.gender === 'Nữ'
    case 'NAM':
      return emp.gender === 'Nam'
    case 'DANG_VIEN':
      return Boolean(emp.partyJoinDate)
    default:
      return true
  }
}

const PAY_RISE_TYPE_NOTES = {
  REGULAR: 'Nâng bậc lương định kỳ thường xuyên theo NĐ 204/2004/NĐ-CP',
  EARLY_MERIT: 'Nâng bậc lương trước thời hạn do lập thành tích xuất sắc trong thực hiện nhiệm vụ',
  EARLY_RETIREMENT: 'Nâng bậc lương trước thời hạn khi có thông báo nghỉ hưu',
  SENIORITY_OVER_GRADE: 'Xét hưởng phụ cấp thâm niên vượt khung do đã giữ bậc cuối cùng của ngạch',
  SYNC_CURRENT: 'Cập nhật mốc lương hiện hưởng theo quyết định gần nhất',
}

const PAY_RISE_WARNING_CLASS = {
  DUE_NOW: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
  UPCOMING_30: 'bg-amber-100 text-amber-800 border-amber-300 font-semibold',
  UPCOMING_90: 'bg-blue-100 text-blue-800 border-blue-200',
  NORMAL: 'bg-slate-100 text-slate-700 border-slate-200',
}

const OWN_RECORD_NOTE = 'Hồ sơ của chính bạn, do người khác của Phòng TCCB xử lý'

const PROFILE_STATUS_BADGE = {
  APPROVED: { label: 'Đã chuẩn hóa', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  PENDING: { label: 'Chờ thẩm tra', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  REJECTED: { label: 'Yêu cầu sửa', cls: 'bg-rose-50 text-rose-700 border-rose-300' },
  DRAFT: { label: 'Bản nháp', cls: 'bg-gray-100 text-gray-700 border-gray-300' },
}

const EDITABLE_PROFILE_FIELDS = [
  'unitId', 'employeeCode', 'birthName', 'otherName', 'dateOfBirth', 'gender',
  'birthPlace', 'hometown', 'ethnicity', 'religion', 'permanentAddress', 'currentAddress',
  'recruitmentOccupation', 'recruitmentDate', 'recruitmentAgency',
  'currentPosition', 'appointmentDate', 'mainDuty',
  'staffCategory', 'civilServiceRank', 'rankAppointmentDate', 'rankCode',
  'educationLevel', 'highestQualification', 'politicalTheory', 'stateManagementLevel',
  'foreignLanguage', 'computerSkill', 'partyJoinDate', 'officialPartyDate',
  'socialOrganizationHistory', 'militaryEnlistmentDate', 'militaryDischargeDate',
  'highestMilitaryRank', 'highestHonorTitle', 'workStrengths',
  'rewards', 'discipline', 'healthStatus', 'heightCm', 'weightKg',
  'bloodType', 'warInvalidCategory', 'policyFamilyStatus',
  'identityNumber', 'identityIssueDate', 'socialInsuranceNumber', 'portraitPhoto',
  'personalHistory', 'foreignRelationsHistory', 'foreignRelativesHistory',
  'agencyAssessment',
]

// Trạng thái không nằm trong form: chỉ đổi khi nộp, duyệt hoặc trả lại
const EMPTY_STAFF_FORM = {
  unitId: '',
  employeeCode: '',
  birthName: '',
  gender: '',
  dateOfBirth: '',
  birthPlace: '',
  hometown: '',
  permanentAddress: '',
  identityNumber: '',
  currentPosition: '',
  staffCategory: '',
  civilServiceRank: '',
  rankCode: '',
  highestQualification: '',
  mainDuty: '',
  recruitmentDate: '',
  partyJoinDate: '',
  agencyAssessment: '',
}

/** Mã gợi ý khi hồ sơ chưa có mã ngạch. Công chức có nhiều ngạch nên để Phòng TCCB tự nhập. */
const fallbackRankCode = (staffCategory) => (staffCategory === 'CONG_CHUC' ? '' : 'V.07.01.03')

const QUALIFICATIONS = ['Tiến sĩ', 'Thạc sĩ', 'Đại học', 'Cao đẳng', 'Trung cấp']

const buildEmployeePayload = (form, baseEmployee = null) => {
  // Máy chủ dựa vào contentVersion để không ghi đè nội dung người khác vừa sửa
  const payload = { contentVersion: baseEmployee?.contentVersion ?? null }
  if (baseEmployee) {
    for (const key of EDITABLE_PROFILE_FIELDS) {
      if (baseEmployee[key] !== undefined && baseEmployee[key] !== '') {
        payload[key] = baseEmployee[key]
      }
    }
  }
  return {
    ...payload,
    unitId: form.unitId ? Number(form.unitId) : null,
    employeeCode: form.employeeCode.trim(),
    birthName: form.birthName.trim(),
    gender: form.gender || null,
    dateOfBirth: form.dateOfBirth || null,
    birthPlace: form.birthPlace.trim() || null,
    hometown: form.hometown.trim() || null,
    permanentAddress: form.permanentAddress.trim() || null,
    identityNumber: form.identityNumber.trim() || null,
    currentPosition: form.currentPosition.trim() || null,
    staffCategory: form.staffCategory || null,
    civilServiceRank: form.civilServiceRank.trim() || null,
    rankCode: form.rankCode.trim() || null,
    highestQualification: form.highestQualification || null,
    mainDuty: form.mainDuty.trim() || null,
    recruitmentDate: form.recruitmentDate || null,
    partyJoinDate: form.partyJoinDate || null,
    agencyAssessment: form.agencyAssessment.trim() || null,
  }
}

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
  const [selectedProfileStatus, setSelectedProfileStatus] = useState('')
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
    if (!window.confirm(`Bạn chắc chắn muốn xóa mốc lương "${sal.grade} (HS ${sal.coefficient})"?`)) return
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
    if (!window.confirm(`${err.message}. Khôi phục hồ sơ cũ này? Hồ sơ sẽ về bản nháp, thông tin vừa nhập không được lưu.`)) return false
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
    if (!window.confirm(`Nộp hồ sơ của ${emp.birthName} (${emp.employeeCode}) để thẩm tra? Người khác của Phòng TCCB sẽ duyệt.`)) return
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
    if (!window.confirm(`Phê duyệt chính thức hồ sơ 2C của cán bộ ${emp.birthName} (${emp.employeeCode})?`)) return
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
      'STT', 'Mã CB', 'Họ và Tên', 'Đơn Vị', 'Loại Cán Bộ', 'Mã Ngạch', 'Tên Ngạch',
      'Chu Kỳ (Năm)', 'Bậc Hiện Tại', 'Hệ Số Hiện Tại', 'Ngày Hưởng',
      'Đến Hạn Dự Kiến', 'Trạng Thái', 'Dự Kiến Nâng', 'Ghi Chú Kỷ Luật'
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
        title="Nghiệp vụ Nhân sự TCCB — Lương, Hợp đồng &amp; Khen thưởng"
        subtitle="Phạm vi: Toàn cơ quan (10 đơn vị trực thuộc) • Theo dõi danh bạ, thẩm định lý lịch, nâng bậc lương NĐ 204 &amp; hợp đồng"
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
              <span className="text-gray-500">Hồ sơ chờ thẩm tra:</span>
              <span className={`font-bold tabular-nums ${pendingRequestsCount > 0 ? 'text-rose-700' : 'text-gray-900'}`}>
                {requestsError ? '—' : pendingRequestsCount}
              </span>
              <span className="text-blue-700 font-medium">Kiểm tra →</span>
            </button>
          ) : null}
        />

        {/* ==================== 3. SUB-TABS ==================== */}
        <div className="flex items-center border-b border-gray-200 overflow-x-auto scrollbar-none gap-0.5">
          <button
            onClick={() => handleTabChange('DIRECTORY', '#directory')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'DIRECTORY'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Danh Bạ Cán Bộ ({totalElements})</span>
          </button>

          {showVerification && (<button
            onClick={() => handleTabChange('VERIFICATION', '#verification')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'VERIFICATION'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Rà Soát Lý Lịch</span>
            {pendingRequestsCount > 0 && (
              <span className="ml-1 px-1 rounded-[2px] text-[10px] bg-rose-700 text-white font-bold tabular-nums">
                {pendingRequestsCount}
              </span>
            )}
          </button>)}

          <button
            onClick={() => handleTabChange('SALARY', '#salary')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'SALARY'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Nâng Bậc Lương</span>
          </button>

          <button
            onClick={() => handleTabChange('CONTRACTS', '#contracts')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'CONTRACTS'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Hợp Đồng Lao Động</span>
          </button>

          <button
            onClick={() => handleTabChange('DISCIPLINE_REWARDS', '#discipline-rewards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'DISCIPLINE_REWARDS'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Khen Thưởng - Kỷ Luật</span>
          </button>

          <button
            onClick={() => handleTabChange('AUDIT_LOGS', '#audit-trail')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'AUDIT_LOGS'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Nhật Ký Lưu Vết</span>
          </button>
        </div>

        {/* ==================== 4. NỘI DUNG TỪNG TAB ==================== */}

        {/* TAB 1: DANH BẠ CÁN BỘ TOÀN CƠ QUAN */}
        {activeTab === 'DIRECTORY' && (
          <div className="space-y-2.5">
            {/* Toolbar tìm kiếm & Lọc theo đơn vị */}
            <div className="border border-gray-200 bg-white px-3 py-2.5 space-y-2">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Tìm theo họ tên cán bộ, mã CB, CCCD..."
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className="w-full rounded-md border border-gray-300 bg-white pl-8 pr-3 py-1 text-xs text-gray-800 transition focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-md bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800 transition"
                  >
                    Tìm kiếm
                  </button>
                </form>

                {/* Dropdown lọc theo Đơn vị, Trạng thái hồ sơ & Thêm cán bộ */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedUnitFilter}
                    onChange={(e) => {
                      setSelectedUnitFilter(e.target.value)
                      setPage(0)
                    }}
                    className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 focus:outline-none focus:border-blue-700"
                  >
                    <option value="">-- Tất cả 10 Đơn vị --</option>
                    {units.map((u) => (
                      <option key={u.unitId} value={u.unitId}>
                        {u.unitCode} - {u.unitName}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedProfileStatus}
                    onChange={(e) => {
                      setSelectedProfileStatus(e.target.value)
                      setPage(0)
                    }}
                    className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 focus:outline-none focus:border-blue-700"
                  >
                    <option value="">Tất cả trạng thái hồ sơ</option>
                    <option value="PENDING">Chờ thẩm tra (PENDING)</option>
                    <option value="DRAFT">Bản nháp (DRAFT)</option>
                    <option value="APPROVED">Đã chuẩn hóa (APPROVED)</option>
                    <option value="REJECTED">Yêu cầu sửa (REJECTED)</option>
                  </select>

                  <select
                    value={size}
                    onChange={(e) => {
                      const newSize = Number(e.target.value)
                      setSize(newSize)
                      setPage(0)
                    }}
                    className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 focus:outline-none focus:border-blue-700"
                  >
                    <option value={10}>10 dòng/trang</option>
                    <option value={20}>20 dòng/trang</option>
                    <option value={50}>50 dòng/trang</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleOpenCreateStaffModal}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800 transition shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm cán bộ</span>
                  </button>
                </div>
              </div>

              {/* Quick filter chips */}
              <div className="flex items-center gap-1 overflow-x-auto pt-2 border-t border-gray-200 scrollbar-none text-xs">
                <span className="text-gray-400 shrink-0 mr-1 font-medium">Lọc nhanh:</span>
                {[
                  { key: 'ALL', label: 'Tất cả' },
                  { key: 'CONG_CHUC', label: 'Công chức' },
                  { key: 'VIEN_CHUC', label: 'Viên chức' },
                  { key: 'CHUA_PHAN_LOAI', label: 'Chưa phân loại' },
                  { key: 'GIANG_VIEN', label: 'Giảng viên' },
                  { key: 'CHUYEN_VIEN', label: 'Chuyên viên' },
                  { key: 'NU', label: 'Cán bộ Nữ' },
                  { key: 'NAM', label: 'Cán bộ Nam' },
                  { key: 'DANG_VIEN', label: 'Đảng viên' },
                ].map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setQuickFilter(chip.key)}
                    className={`rounded-md px-2 py-0.5 text-[11.5px] font-medium transition ${
                      quickFilter === chip.key
                        ? 'bg-blue-700 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bảng danh sách cán bộ */}
            <div className={TABLE_CLASSES.wrapper}>
              {loadingEmployees ? (
                <div className="py-12 text-center text-gray-500 text-xs">
                  <RefreshCw className="mx-auto h-5 w-5 animate-spin text-blue-700 mb-2" />
                  <p>Đang tải danh bạ cán bộ toàn cơ quan...</p>
                </div>
              ) : employeesError ? (
                <LoadError what="danh bạ cán bộ" message={employeesError} />
              ) : filteredEmployees.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  Không tìm thấy cán bộ nào phù hợp với điều kiện tìm kiếm.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className="px-2.5 py-2 w-11 text-center border-r border-gray-200">STT</th>
                        <th className={TABLE_CLASSES.th}>Cán Bộ / Nhân Sự</th>
                        <th className={TABLE_CLASSES.th}>Đơn Vị Công Tác</th>
                        <th className={TABLE_CLASSES.th}>Chức Vụ &amp; Ngạch</th>
                        <th className={TABLE_CLASSES.th}>Học Vị &amp; Chuyên Ngành</th>
                        <th className={TABLE_CLASSES.th}>CCCD Định Danh</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Trạng Thái</th>
                        <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {filteredEmployees.map((staff, idx) => {
                        const stt = page * size + idx + 1
                        const initials = getInitials(staff.birthName)
                        const badgeInfo = PROFILE_STATUS_BADGE[staff.profileStatus] || PROFILE_STATUS_BADGE.DRAFT
                        const isPending2C = staff.profileStatus === 'PENDING'
                        const isBusy2C = processingProfileActionId === staff.employeeId
                        const own = isOwnRecord(staff.employeeId)
                        // Hồ sơ của mình chỉ sửa được khi chưa duyệt hoặc đang được mở cổng, như mọi cán bộ
                        const ownEditLocked =
                          own && !['DRAFT', 'REJECTED'].includes(staff.profileStatus) && !staff.isEditWindowActive

                        return (
                          <tr key={staff.employeeId || idx} className={TABLE_CLASSES.tr}>
                            <td className="px-2.5 py-2 text-center text-xs text-gray-400 font-mono tabular-nums border-r border-gray-200">
                              {stt}
                            </td>

                            <td className={TABLE_CLASSES.td}>
                              <div className="flex items-center gap-2">
                                <div className="h-6 w-6 shrink-0 rounded-sm flex items-center justify-center font-semibold text-[10px] bg-gray-100 border border-gray-300 text-gray-700">
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-gray-900 truncate">
                                      {staff.birthName}
                                    </span>
                                    {staff.partyJoinDate && (
                                      <span className="rounded-sm bg-gray-100 px-1 py-0 text-[10px] font-medium text-gray-700 border border-gray-300" title="Đảng viên">
                                        ĐV
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
                                    <span className="font-mono">{staff.employeeCode}</span>
                                    <span>•</span>
                                    <span>{staff.gender}</span>
                                    {staff.dateOfBirth && (
                                      <>
                                        <span>•</span>
                                        <span>{new Date(staff.dateOfBirth).toLocaleDateString('vi-VN')}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>
                              {units.find((unit) => unit.unitId === staff.unitId)?.unitName || 'Chưa gán đơn vị'}
                            </td>

                            <td className={`${TABLE_CLASSES.td} text-xs`}>
                              <div className="font-medium text-gray-800">
                                {staff.currentPosition || 'Cán bộ'}
                              </div>
                              <div className="text-[11px] text-gray-500">
                                {staff.civilServiceRank || 'Chưa xếp ngạch'}
                              </div>
                              <div className={`text-[11px] ${staff.staffCategory ? 'text-gray-500' : 'font-medium text-amber-700'}`}>
                                {staffCategoryLabel(staff.staffCategory)}
                              </div>
                            </td>

                            <td className={`${TABLE_CLASSES.td} text-xs`}>
                              <div className="font-medium text-gray-800">
                                {staff.highestQualification || 'Chưa cập nhật'}
                              </div>
                              <div className="text-[11px] text-gray-400 truncate max-w-[200px]">
                                {staff.mainDuty || 'Thực hiện nhiệm vụ được giao'}
                              </div>
                            </td>

                            <td className={`${TABLE_CLASSES.td} font-mono text-xs text-gray-600 tabular-nums`}>
                              {staff.identityNumber || '—'}
                            </td>

                            <td className={`${TABLE_CLASSES.td} text-center`}>
                              <span className={`inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium border leading-5 ${badgeInfo.cls}`}>
                                {badgeInfo.label}
                              </span>
                            </td>

                            <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                              <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStaffFor2C(staff)}
                                  title="Xem Lý lịch chuẩn 2C-BNV"
                                  className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-50 hover:text-blue-700 transition"
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>2C</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setFilesStaff(staff)}
                                  title="Xem hồ sơ số hóa"
                                  aria-label={`Xem hồ sơ số hóa của ${staff.birthName}`}
                                  className="rounded border border-gray-300 bg-white p-1 text-gray-600 hover:bg-gray-50 hover:text-blue-700 transition"
                                >
                                  <Paperclip className="h-3.5 w-3.5" />
                                </button>
                                {/* Người chưa có mốc lương nào không nằm trong danh sách nâng bậc, ghi từ đây */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenHistoryModal({ ...staff, fullName: staff.birthName })}
                                  title="Quá trình lương"
                                  className="rounded border border-gray-300 bg-white px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-50 hover:text-blue-700 transition"
                                >
                                  Lương
                                </button>
                                <button
                                  type="button"
                                  disabled={ownEditLocked}
                                  onClick={() => handleOpenEditStaffModal(staff)}
                                  title={ownEditLocked ? OWN_RECORD_NOTE : 'Chỉnh sửa thông tin hồ sơ'}
                                  className="rounded border border-gray-300 bg-white p-1 text-gray-600 hover:bg-gray-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40 transition"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                {(staff.profileStatus === 'DRAFT' || staff.profileStatus === 'REJECTED') && (
                                  <button
                                    type="button"
                                    disabled={isBusy2C}
                                    onClick={() => handleSubmitProfile2C(staff)}
                                    title="Nộp thẩm tra"
                                    aria-label={`Nộp thẩm tra hồ sơ ${staff.birthName}`}
                                    className="rounded border border-blue-300 bg-white p-1 text-blue-700 hover:bg-blue-50 disabled:opacity-40 transition"
                                  >
                                    <Send className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {isPending2C && !own && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isBusy2C}
                                      onClick={() => handleApproveProfile2C(staff)}
                                      title="Phê duyệt chuẩn hóa hồ sơ 2C"
                                      className="rounded bg-emerald-600 p-1 text-white hover:bg-emerald-700 disabled:opacity-40 transition"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy2C}
                                      onClick={() => {
                                        setRejectTargetStaff(staff)
                                        setRejectReason('')
                                      }}
                                      title="Từ chối / Trả lại hồ sơ 2C"
                                      className="rounded border border-rose-300 bg-white p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-40 transition"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  disabled={own}
                                  onClick={() => setDeleteTargetStaff(staff)}
                                  title={own ? OWN_RECORD_NOTE : 'Xóa mềm hồ sơ cán bộ'}
                                  className="rounded border border-gray-300 bg-white p-1 text-gray-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40 transition"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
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

              {/* Phân trang */}
              <div className="flex items-center justify-between border-t border-gray-200 px-3 py-2 text-xs text-gray-600 bg-gray-50 tabular-nums">
                <div>
                  Hiển thị <strong className="text-gray-800">{employees.length > 0 ? page * size + 1 : 0}</strong>–<strong className="text-gray-800">{Math.min((page + 1) * size, totalElements)}</strong> / <strong className="text-gray-800">{totalElements}</strong> cán bộ
                </div>
                <div className="flex items-center gap-1">
                  <button
                    disabled={page <= 0}
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 font-medium text-gray-700">
                    {page + 1} / {totalPages}
                  </span>
                  <button
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RÀ SOÁT & THẨM ĐỊNH LÝ LỊCH */}
        {activeTab === 'VERIFICATION' && (
          <div className="space-y-2.5">
            <div className="border border-gray-200 bg-white px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-gray-700 mr-1">Trạng thái:</span>
                {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setRequestStatusFilter(st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                      requestStatusFilter === st
                        ? 'bg-blue-700 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                    }`}
                  >
                    {st === 'ALL' ? 'Tất cả' : st === 'PENDING' ? 'Chờ thẩm tra' : st === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
                  </button>
                ))}
              </div>

              <div className="text-xs text-gray-500 tabular-nums">
                Tổng: <strong className="text-gray-900">{requests.length}</strong> yêu cầu
              </div>
            </div>

            <div className={TABLE_CLASSES.wrapper}>
              {loadingRequests ? (
                <div className="py-12 text-center text-gray-500 text-xs">
                  Đang nạp danh sách yêu cầu thẩm định...
                </div>
              ) : requestsError ? (
                <LoadError what="yêu cầu bổ sung lý lịch" message={requestsError} />
              ) : requests.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  Hiện không có yêu cầu bổ sung lý lịch nào cần thẩm tra.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className="px-2.5 py-2 w-11 text-center border-r border-gray-200">STT</th>
                        <th className={TABLE_CLASSES.th}>Cán Bộ Đề Nghị</th>
                        <th className={TABLE_CLASSES.th}>Đơn Vị Trực Thuộc</th>
                        <th className={TABLE_CLASSES.th}>Mục Bổ Sung / Thay Đổi</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Ngày Gửi</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Trạng Thái</th>
                        <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {requests.map((req, idx) => (
                        <tr key={req.requestId || idx} className={TABLE_CLASSES.tr}>
                          <td className="px-2.5 py-2 text-center text-xs text-gray-400 font-mono tabular-nums border-r border-gray-200">
                            {idx + 1}
                          </td>
                          <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>
                            {req.requesterName || 'Cán bộ'}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>
                            {req.unitName || 'Đơn vị'}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-xs text-gray-600 max-w-[260px] truncate`}>
                            {req.requestedContent || req.note || 'Cập nhật bằng cấp, văn bằng chứng chỉ mới'}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-xs text-gray-500 text-center tabular-nums`}>
                            {req.createdAt ? new Date(req.createdAt).toLocaleDateString('vi-VN') : 'Mới gửi'}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-center`}>
                            {req.requestStatus === 'PENDING' ? (
                              <span className="inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-300 leading-5">
                                Chờ thẩm tra
                              </span>
                            ) : req.requestStatus === 'APPROVED' ? (
                              <span className="inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium bg-gray-800 text-white border border-gray-800 leading-5">
                                Đã duyệt
                              </span>
                            ) : (
                              <span className="inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-300 leading-5">
                                Từ chối
                              </span>
                            )}
                          </td>
                          <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                            {req.requestStatus === 'PENDING' ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => handleOpenReview(req, 'APPROVED')}
                                  className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 transition"
                                >
                                  Duyệt
                                </button>
                                <button
                                  onClick={() => handleOpenReview(req, 'REJECTED')}
                                  className="px-2.5 py-1 rounded-md border border-rose-300 text-rose-700 text-xs font-medium hover:bg-rose-50 transition"
                                >
                                  Từ chối
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-gray-400 italic">Đã xử lý</span>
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

        {/* TAB 3: KẾ HOẠCH & CẢNH BÁO NÂNG BẬC LƯƠNG ĐỊNH KỲ */}
        {activeTab === 'SALARY' && (
          <div className="space-y-2.5">
            <div className="border border-gray-200 bg-white px-3.5 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <h3 className="text-[13px] font-semibold text-gray-900">
                  Kế Hoạch &amp; Cảnh Báo Nâng Bậc Lương Định Kỳ (NĐ 204/2004/NĐ-CP)
                </h3>
                <p className="text-xs text-gray-500">
                  Theo dõi chu kỳ 36 tháng (ngạch A1–A3) / 24 tháng (ngạch B–C), kiểm tra kịch khung bậc và tạm hoãn do kỷ luật (TT 08/2013/TT-BNV)
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleExportPayRises}
                  disabled={loadingPayRises || filteredPayRises.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-300 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition"
                >
                  <Download className="w-3.5 h-3.5 text-gray-600" />
                  <span>Xuất DS nâng bậc</span>
                </button>
                <button
                  onClick={loadPayRises}
                  disabled={loadingPayRises}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-300 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingPayRises ? 'animate-spin text-blue-700' : 'text-gray-600'}`} />
                  <span>Làm mới</span>
                </button>
              </div>
            </div>

            <StatsBar
              unknown={Boolean(payRisesError)}
              items={[
                {
                  label: 'Đã đến hạn nâng bậc',
                  value: payRiseWarnings.filter(w => w.daysRemaining <= 0).length,
                  suffix: 'cán bộ',
                  boldValue: true,
                  valueClass: payRiseWarnings.some(w => w.daysRemaining <= 0) ? 'text-rose-700' : 'text-gray-900',
                },
                {
                  label: 'Sắp đến hạn (≤30 ngày)',
                  value: payRiseWarnings.filter(w => w.daysRemaining > 0 && w.daysRemaining <= 30).length,
                  suffix: 'cán bộ',
                },
                {
                  label: 'Đến hạn quý tới (≤90 ngày)',
                  value: payRiseWarnings.filter(w => w.daysRemaining > 30 && w.daysRemaining <= 90).length,
                  suffix: 'cán bộ',
                },
                {
                  label: 'Hoãn do kỷ luật',
                  value: payRiseWarnings.filter(w => w.hasActiveDiscipline).length,
                  suffix: 'cán bộ',
                  valueClass: payRiseWarnings.some(w => w.hasActiveDiscipline) ? 'text-amber-700' : 'text-gray-900',
                },
              ]}
              rightSlot={
                <span className="text-xs text-gray-500 tabular-nums">
                  Hiển thị: <strong className="text-gray-900">{filteredPayRises.length}</strong> / {payRiseWarnings.length} người
                </span>
              }
            />

            {/* Thanh tìm kiếm & lọc Tab Lương */}
            <div className="border border-gray-200 bg-white px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center gap-2.5">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={salaryKeyword}
                  onChange={(e) => {
                    setSalaryKeyword(e.target.value)
                    setSalaryPage(0)
                  }}
                  placeholder="Tìm theo họ tên, mã cán bộ, mã ngạch..."
                  className="w-full rounded-md border border-gray-300 pl-8 pr-3 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
              <select
                value={salaryUnitFilter}
                onChange={(e) => {
                  setSalaryUnitFilter(e.target.value)
                  setSalaryPage(0)
                }}
                className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs bg-white focus:border-blue-600 focus:outline-none"
              >
                <option value="">Tất cả đơn vị ({units.length})</option>
                {units.map((u) => (
                  <option key={u.unitId} value={u.unitId}>{u.unitName}</option>
                ))}
              </select>
              <select
                value={salaryStatusFilter}
                onChange={(e) => {
                  setSalaryStatusFilter(e.target.value)
                  setSalaryPage(0)
                }}
                className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs bg-white focus:border-blue-600 focus:outline-none"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="DUE_NOW">Đã đến hạn nâng bậc</option>
                <option value="UPCOMING_30">Sắp đến hạn (≤ 30 ngày)</option>
                <option value="UPCOMING_90">Đến hạn quý tới (≤ 90 ngày)</option>
                <option value="DISCIPLINED">Đang hoãn nâng bậc (Kỷ luật)</option>
                <option value="AT_MAX_GRADE">Kịch khung (Xét vượt khung)</option>
              </select>
              {(salaryKeyword || salaryUnitFilter || salaryStatusFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSalaryKeyword('')
                    setSalaryUnitFilter('')
                    setSalaryStatusFilter('ALL')
                    setSalaryPage(0)
                  }}
                  className="px-2.5 py-1.5 rounded-md border border-gray-300 text-xs text-gray-600 hover:bg-gray-50 shrink-0"
                >
                  Xóa lọc
                </button>
              )}
            </div>

            <div className={TABLE_CLASSES.wrapper}>
              {loadingPayRises ? (
                <div className="p-10 text-center text-gray-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto text-blue-700 mb-2" />
                  <p className="text-xs">Đang quét dữ liệu niên hạn ngạch bậc lương toàn cơ quan...</p>
                </div>
              ) : payRisesError ? (
                <LoadError what="danh sách nâng bậc lương" message={payRisesError} />
              ) : filteredPayRises.length === 0 ? (
                <div className="p-10 text-center text-gray-500 text-xs">
                  Không có cán bộ nào phù hợp điều kiện lọc nâng bậc lương.
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className={TABLE_CLASSES.table}>
                      <thead>
                        <tr className={TABLE_CLASSES.theadRow}>
                          <th className="px-2.5 py-2 w-11 text-center border-r border-gray-200">STT</th>
                          <th className={TABLE_CLASSES.th}>Cán Bộ / Nhân Sự</th>
                          <th className={TABLE_CLASSES.th}>Đơn Vị Công Tác</th>
                          <th className={TABLE_CLASSES.th}>Ngạch &amp; Bậc Hiện Tại</th>
                          <th className={`${TABLE_CLASSES.th} text-center`}>Ngày Hưởng</th>
                          <th className={`${TABLE_CLASSES.th} text-center`}>Đến Hạn Dự Kiến</th>
                          <th className={`${TABLE_CLASSES.th} text-center`}>Trạng Thái</th>
                          <th className={`${TABLE_CLASSES.th} text-center`}>Dự Kiến Nâng</th>
                          <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao Tác</th>
                        </tr>
                      </thead>
                      <tbody className={TABLE_CLASSES.tbody}>
                        {paginatedPayRises.map((item, idx) => (
                          <tr key={item.employeeId || idx} className={TABLE_CLASSES.tr}>
                            <td className="px-2.5 py-2 text-center text-xs text-gray-400 font-mono tabular-nums border-r border-gray-200">
                              {salaryPage * salarySize + idx + 1}
                            </td>
                            <td className={TABLE_CLASSES.td}>
                              <div className="font-medium text-gray-900">{item.fullName}</div>
                              <div className="text-[11px] font-mono text-gray-500">{item.employeeCode}</div>
                            </td>
                            <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>
                              {item.unitName}
                            </td>
                            <td className={`${TABLE_CLASSES.td} text-xs`}>
                              <div className="font-medium text-gray-800">
                                {item.currentGrade} (HS: {item.currentCoefficient})
                                {item.atMaxGrade && (
                                  <span className="ml-1.5 inline-block rounded-sm bg-indigo-50 border border-indigo-200 px-1 text-[10px] text-indigo-700">
                                    Kịch khung
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-gray-500">
                                <span className="font-mono">{item.rankCode || '—'}</span>
                                {item.rankName ? ` • ${item.rankName}` : ''}
                              </div>
                              <div className={`text-[11px] ${item.staffCategory ? 'text-gray-500' : 'font-medium text-amber-700'}`}>
                                {staffCategoryLabel(item.staffCategory)}
                              </div>
                            </td>
                            <td className={`${TABLE_CLASSES.td} text-center text-xs text-gray-600 tabular-nums`}>
                              {item.currentEffectiveDate ? new Date(item.currentEffectiveDate).toLocaleDateString('vi-VN') : '—'}
                            </td>
                            <td className={`${TABLE_CLASSES.td} text-center text-xs tabular-nums`}>
                              <div className="font-medium text-gray-800">
                                {item.nextPayRiseDate ? new Date(item.nextPayRiseDate).toLocaleDateString('vi-VN') : '—'}
                              </div>
                              <div className="text-[10px] text-gray-500">
                                Chu kỳ {item.cycleYears || 3} năm
                              </div>
                            </td>
                            <td className={`${TABLE_CLASSES.td} text-center`}>
                              <div className="flex flex-col items-center gap-1">
                                <span className={`inline-block px-1.5 py-0 rounded-sm text-[11px] border leading-5 ${PAY_RISE_WARNING_CLASS[item.warningStatus] ?? PAY_RISE_WARNING_CLASS.NORMAL}`}>
                                  {item.warningLabel}
                                </span>
                                {item.hasActiveDiscipline && (
                                  <span
                                    title={item.disciplineNote}
                                    className="inline-flex items-center gap-1 px-1.5 py-0 rounded-sm text-[10px] border border-amber-300 bg-amber-50 text-amber-800 leading-4"
                                  >
                                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                                    Hoãn {item.postponedMonths} tháng (Kỷ luật)
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className={`${TABLE_CLASSES.td} text-center text-xs font-semibold text-gray-900 tabular-nums`}>
                              {item.suggestedNextGrade} ({item.suggestedNextCoeff})
                            </td>
                            <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                              <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                                <button
                                  disabled={isOwnRecord(item.employeeId)}
                                  title={isOwnRecord(item.employeeId) ? OWN_RECORD_NOTE : undefined}
                                  onClick={() => handleOpenNewPayRiseModal(item)}
                                  className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 transition"
                                >
                                  {item.atMaxGrade ? 'Xét vượt khung' : 'Nâng bậc'}
                                </button>
                                <button
                                  onClick={() => handleOpenHistoryModal(item)}
                                  className="text-xs text-blue-700 hover:underline"
                                >
                                  Lịch sử
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Phân trang Tab Lương */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-gray-200 bg-gray-50/70 px-3.5 py-2 text-xs text-gray-600">
                    <div>
                      Hiển thị{' '}
                      <strong className="text-gray-900">{salaryPage * salarySize + 1}</strong>–
                      <strong className="text-gray-900">{Math.min((salaryPage + 1) * salarySize, filteredPayRises.length)}</strong> /{' '}
                      <strong className="text-gray-900">{filteredPayRises.length}</strong> cán bộ
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={salarySize}
                        onChange={(e) => {
                          setSalarySize(Number(e.target.value))
                          setSalaryPage(0)
                        }}
                        className="rounded border border-gray-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value={10}>10 / trang</option>
                        <option value={15}>15 / trang</option>
                        <option value={30}>30 / trang</option>
                        <option value={50}>50 / trang</option>
                      </select>
                      <button
                        type="button"
                        disabled={salaryPage === 0}
                        onClick={() => setSalaryPage((p) => Math.max(0, p - 1))}
                        className="inline-flex items-center rounded border border-gray-300 bg-white p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="tabular-nums font-medium text-gray-800">
                        Trang {Math.min(salaryPage + 1, salaryTotalPages)} / {salaryTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={salaryPage + 1 >= salaryTotalPages}
                        onClick={() => setSalaryPage((p) => Math.min(salaryTotalPages - 1, p + 1))}
                        className="inline-flex items-center rounded border border-gray-300 bg-white p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
                  <Award className="w-5 h-5" />
                </span>
                <h3 className="font-bold text-slate-900 text-base">
                  {editingSalaryId ? 'Chỉnh Sửa Mốc Lương Đã Lưu' : 'Ban Hành Quyết Định Nâng Bậc Lương'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowNewPayRiseModal(false)
                  setEditingSalaryId(null)
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitNewPayRise} className="mt-4 space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500">Cán bộ được xét:</span>{' '}
                <strong className="text-slate-900 text-sm">{newPayRiseForm.employeeName}</strong>
              </div>

              {!editingSalaryId && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hình thức xét lương</label>
                  <select
                    value={newPayRiseForm.payRiseType}
                    onChange={(e) => {
                      const nextType = e.target.value
                      setNewPayRiseForm({
                        ...newPayRiseForm,
                        payRiseType: nextType,
                        notes: PAY_RISE_TYPE_NOTES[nextType] || newPayRiseForm.notes,
                      })
                    }}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="REGULAR">Nâng bậc lương thường xuyên đúng hạn (NĐ 204/2004)</option>
                    <option value="EARLY_MERIT">Nâng bậc lương trước thời hạn (thành tích xuất sắc)</option>
                    <option value="EARLY_RETIREMENT">Nâng bậc lương trước thời hạn (chờ nghỉ hưu)</option>
                    <option value="SENIORITY_OVER_GRADE">Xét phụ cấp thâm niên vượt khung (kịch khung bậc)</option>
                    <option value="SYNC_CURRENT">Cập nhật / bổ sung mốc lương hiện hưởng</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mã ngạch *</label>
                  <input
                    type="text"
                    required
                    value={newPayRiseForm.rankCode}
                    onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, rankCode: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Bậc lương mới *</label>
                  <input
                    type="text"
                    required
                    value={newPayRiseForm.grade}
                    onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, grade: e.target.value })}
                    placeholder="ví dụ: Bậc 4"
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hệ số lương mới *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newPayRiseForm.coefficient}
                    onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, coefficient: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:outline-none focus:border-indigo-500 font-bold text-indigo-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phụ cấp chức vụ / vượt khung</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newPayRiseForm.allowanceCoefficient}
                    onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, allowanceCoefficient: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Số quyết định nâng lương *</label>
                  <input
                    type="text"
                    required
                    value={newPayRiseForm.decisionNumber}
                    onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, decisionNumber: e.target.value })}
                    placeholder="VD: 125/QĐ-BNV"
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày ban hành quyết định *</label>
                  <input
                    type="date"
                    required
                    value={newPayRiseForm.decisionDate}
                    onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, decisionDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ngày bắt đầu hưởng bậc mới *</label>
                <input
                  type="date"
                  required
                  value={newPayRiseForm.monthYear}
                  onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, monthYear: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Căn cứ / Ghi chú</label>
                <input
                  type="text"
                  value={newPayRiseForm.notes}
                  onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewPayRiseModal(false)
                    setEditingSalaryId(null)
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submittingPayRise}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700 active:scale-95 transition"
                >
                  {submittingPayRise ? 'Đang lưu...' : (editingSalaryId ? 'Cập Nhật Mốc Lương' : 'Lưu Quyết Định Nâng Bậc')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XEM LỊCH SỬ CÁC BẬC LƯƠNG CỦA CÁN BỘ */}
      {showSalaryHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Lịch Sử Diễn Biến Ngạch Bậc Lương
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cán bộ: <strong className="text-slate-800">{selectedEmpForSalary?.fullName}</strong> ({selectedEmpForSalary?.employeeCode})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isOwnRecord(selectedEmpForSalary?.employeeId)}
                  title={isOwnRecord(selectedEmpForSalary?.employeeId) ? OWN_RECORD_NOTE : undefined}
                  onClick={handleOpenAddCurrentSalaryModal}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm mốc lương</span>
                </button>
                <button onClick={() => setShowSalaryHistoryModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mt-4">
              {loadingHistories ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto text-indigo-600 mb-2" />
                  Đang tải quá trình lương...
                </div>
              ) : historiesError ? (
                <LoadError what="quá trình lương" message={historiesError} />
              ) : salaryHistoriesList.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  Chưa có bản ghi lịch sử lương nào cho cán bộ này. Bạn có thể bấm <strong>Thêm mốc lương</strong> để cập nhật mốc lương hiện hưởng.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200">
                        <th className="py-2.5 px-3">Bậc Lương</th>
                        <th className="py-2.5 px-3">Hệ Số</th>
                        <th className="py-2.5 px-3">Phụ Cấp</th>
                        <th className="py-2.5 px-3">Ngày Hưởng</th>
                        <th className="py-2.5 px-3">Số Quyết Định</th>
                        <th className="py-2.5 px-3">Trạng Thái</th>
                        <th className="py-2.5 px-3 text-right">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {salaryHistoriesList.map((sal, sIdx) => (
                        <tr key={sal.salaryHistoryId || sIdx} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-bold text-indigo-700">{sal.grade}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-800">{sal.coefficient}</td>
                          <td className="py-2.5 px-3 text-slate-600">{sal.allowanceCoefficient ?? '—'}</td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {sal.monthYear ? new Date(sal.monthYear).toLocaleDateString('vi-VN') : '—'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{sal.decisionNumber || '—'}</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              sIdx === 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {sIdx === 0 ? 'Hiện tại' : 'Lịch sử cũ'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isOwnRecord(selectedEmpForSalary?.employeeId)}
                                onClick={() => handleOpenEditSalaryModal(sal)}
                                title="Chỉnh sửa mốc lương"
                                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-blue-700 disabled:opacity-40 transition"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={deletingSalaryId === sal.salaryHistoryId || isOwnRecord(selectedEmpForSalary?.employeeId)}
                                onClick={() => handleDeleteSalaryHistory(sal)}
                                title="Xóa mốc lương"
                                className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSalaryHistoryModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL THẨM TRA DUYỆT YÊU CẦU */}
      {reviewModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {reviewAction === 'APPROVED' ? 'Thẩm Tra Phê Duyệt Hồ Sơ' : 'Từ Chối Đề Nghị Bổ Sung'}
              </h3>
              <button onClick={() => setReviewModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-700">
              <p>Cán bộ đề nghị: <strong className="text-slate-900">{selectedRequest.requesterName}</strong></p>
              <p>Đơn vị: <strong>{selectedRequest.unitName}</strong></p>
              <RequestedChangePreview request={selectedRequest} />

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Ý kiến thẩm tra của Chuyên viên TCCB:
                </label>
                <textarea
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Ghi rõ kết quả đối chiếu hồ sơ gốc..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={submittingReview}
                onClick={handleConfirmReview}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition ${
                  reviewAction === 'APPROVED' ? 'bg-teal-600 hover:bg-teal-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submittingReview ? 'Đang lưu...' : reviewAction === 'APPROVED' ? 'Xác nhận Phê Duyệt' : 'Xác nhận Từ Chối'}
              </button>
            </div>
          </div>
        </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingStaff ? 'Cập Nhật Hồ Sơ Cán Bộ' : 'Thêm Mới Hồ Sơ Cán Bộ'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Phòng Tổ chức cán bộ quản lý trực tiếp hồ sơ nhân sự toàn cơ quan
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowStaffFormModal(false)
                  setEditingStaff(null)
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitStaffForm} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Đơn vị công tác *</label>
                  <select
                    required
                    disabled={Boolean(editingStaff)}
                    value={staffForm.unitId}
                    onChange={(e) => setStaffForm({ ...staffForm, unitId: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white focus:border-blue-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
                  >
                    <option value="">-- Chọn đơn vị --</option>
                    {units.map((u) => (
                      <option key={u.unitId} value={u.unitId}>
                        {u.unitCode} - {u.unitName}
                      </option>
                    ))}
                  </select>
                  {editingStaff && (
                    <p className="mt-1 text-slate-500">Đổi đơn vị bằng quyết định điều chuyển của Trưởng phòng TCCB.</p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mã cán bộ *</label>
                  <input
                    type="text"
                    required
                    value={staffForm.employeeCode}
                    onChange={(e) => setStaffForm({ ...staffForm, employeeCode: e.target.value })}
                    placeholder="VD: CB01099"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Họ và tên khai sinh *</label>
                  <input
                    type="text"
                    required
                    value={staffForm.birthName}
                    onChange={(e) => setStaffForm({ ...staffForm, birthName: e.target.value })}
                    placeholder="VD: Nguyễn Văn An"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Số CCCD</label>
                  <input
                    type="text"
                    value={staffForm.identityNumber}
                    onChange={(e) => setStaffForm({ ...staffForm, identityNumber: e.target.value })}
                    placeholder="VD: 038089001234"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Giới tính</label>
                  <select
                    value={staffForm.gender}
                    onChange={(e) => setStaffForm({ ...staffForm, gender: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">-- Chọn --</option>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày sinh</label>
                  <input
                    type="date"
                    value={staffForm.dateOfBirth}
                    onChange={(e) => setStaffForm({ ...staffForm, dateOfBirth: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nơi sinh</label>
                  <input
                    type="text"
                    maxLength={500}
                    value={staffForm.birthPlace}
                    onChange={(e) => setStaffForm({ ...staffForm, birthPlace: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quê quán</label>
                  <input
                    type="text"
                    maxLength={500}
                    value={staffForm.hometown}
                    onChange={(e) => setStaffForm({ ...staffForm, hometown: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Hộ khẩu thường trú</label>
                  <input
                    type="text"
                    maxLength={500}
                    value={staffForm.permanentAddress}
                    onChange={(e) => setStaffForm({ ...staffForm, permanentAddress: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Chức vụ hiện tại</label>
                  <input
                    type="text"
                    value={staffForm.currentPosition}
                    onChange={(e) => setStaffForm({ ...staffForm, currentPosition: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="staff-category" className="block font-semibold text-slate-700 mb-1">Loại cán bộ *</label>
                  <select
                    id="staff-category"
                    required
                    value={staffForm.staffCategory}
                    onChange={(e) => setStaffForm({ ...staffForm, staffCategory: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">-- Chọn --</option>
                    {STAFF_CATEGORIES.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngạch</label>
                  <input
                    type="text"
                    value={staffForm.civilServiceRank}
                    onChange={(e) => setStaffForm({ ...staffForm, civilServiceRank: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mã ngạch</label>
                  <input
                    type="text"
                    value={staffForm.rankCode}
                    onChange={(e) => setStaffForm({ ...staffForm, rankCode: e.target.value })}
                    placeholder={staffForm.staffCategory === 'CONG_CHUC' ? 'VD: 01.003' : 'VD: V.07.01.03'}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Trình độ chuyên môn</label>
                  <select
                    value={staffForm.highestQualification}
                    onChange={(e) => setStaffForm({ ...staffForm, highestQualification: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">-- Chọn --</option>
                    {(staffForm.highestQualification && !QUALIFICATIONS.includes(staffForm.highestQualification)
                      ? [staffForm.highestQualification, ...QUALIFICATIONS]
                      : QUALIFICATIONS
                    ).map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày tuyển dụng</label>
                  <input
                    type="date"
                    value={staffForm.recruitmentDate}
                    onChange={(e) => setStaffForm({ ...staffForm, recruitmentDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block font-semibold text-slate-700 mb-1">Trạng thái hồ sơ</span>
                  <p className="py-2 text-slate-900">
                    {(PROFILE_STATUS_BADGE[editingStaff?.profileStatus] || PROFILE_STATUS_BADGE.DRAFT).label}
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Công việc chính được giao</label>
                  <input
                    type="text"
                    value={staffForm.mainDuty}
                    onChange={(e) => setStaffForm({ ...staffForm, mainDuty: e.target.value })}
                    placeholder="VD: Giảng dạy và Nghiên cứu khoa học"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Nhận xét, đánh giá của cơ quan (in trên mẫu 2C)</label>
                  <textarea
                    rows={3}
                    value={staffForm.agencyAssessment}
                    onChange={(e) => setStaffForm({ ...staffForm, agencyAssessment: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <p className="text-slate-600">
                Nộp thẩm tra cần đủ: họ tên, ngày sinh, giới tính, nơi sinh, quê quán, hộ khẩu thường trú, số CCCD.
              </p>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowStaffFormModal(false)
                    setEditingStaff(null)
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submittingStaffForm}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {submittingStaffForm ? 'Đang lưu...' : (editingStaff ? 'Lưu Thay Đổi' : 'Tạo Hồ Sơ')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TỪ CHỐI HỒ SƠ 2C THẨM TRA (PENDING -> REJECTED) */}
      {rejectTargetStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">Trả Lại Hồ Sơ 2C Để Bổ Sung</h3>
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
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-xs focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTargetStaff(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={processingProfileActionId === rejectTargetStaff.employeeId}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-rose-200">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700 shrink-0">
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
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={deletingStaff}
                onClick={handleConfirmDeleteStaff}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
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
