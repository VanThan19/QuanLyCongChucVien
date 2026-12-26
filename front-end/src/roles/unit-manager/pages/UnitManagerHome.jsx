import {
  useState,
  useEffect,
  useMemo,
  useCallback,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  FileSpreadsheet,
  Unlock,
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import StatsBar from '@/shared/components/StatsBar'
import { exportStaffList } from '@/shared/utils/exportStaffList'
import StaffRecordModal from '@/shared/components/StaffRecordModal'
import UnitEvaluationTab from '../components/UnitEvaluationTab'
import UnitAiReportTab from '../components/UnitAiReportTab'
import {
  fetchUnitEmployees,
  fetchUnitInfo,
  fetchUnitRequests,
  reviewUnitRequest,
  unlockProfileEdit,
  lockProfileEdit,
  bulkUnlockProfileEdit,
  bulkLockProfileEdit,
} from '@/shared/api/unitEmployeeApi'
import { confirmDialog } from '@/shared/utils/confirmDialog'
import {
  isTccbExclusiveField,
} from '@/roles/unit-manager/utils/unitHelpers'
import StaffTab from '@/roles/unit-manager/components/StaffTab'
import UnitRequestsTab from '@/roles/unit-manager/components/UnitRequestsTab'
import ReviewRequestModal from '@/roles/unit-manager/components/ReviewRequestModal'
import UnlockProfileModal from '@/roles/unit-manager/components/UnlockProfileModal'
import RequestDetailModal from '@/roles/unit-manager/components/RequestDetailModal'

export default function UnitManagerHome() {
  const { token, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Tab chính: 'STAFF' (Danh sách cán bộ), 'EVALUATION', 'REQUESTS', 'AI_REPORT'
  const [activeTab, setActiveTab] = useState('STAFF');

  const handleTabChange = (tabKey, hashKey) => {
    setActiveTab(tabKey);
    navigate(`/unit-manager${hashKey}`, { replace: true });
  };

  useEffect(() => {
    const hash = location.hash;
    if (hash === '#evaluations' || hash === '#evaluation') setActiveTab('EVALUATION');
    else if (hash === '#requests') setActiveTab('REQUESTS');
    else if (hash === '#ai-report' || hash === '#ai') setActiveTab('AI_REPORT');
    else if (hash === '#staff' || !hash) setActiveTab('STAFF');
  }, [location.hash]);

  // State đơn vị & dữ liệu cán bộ
  const [unitInfo, setUnitInfo] = useState(null);
  const [rawEmployees, setRawEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Phân trang & Tìm kiếm & Số bản ghi
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const statusFilter = '';
  const [quickFilter, setQuickFilter] = useState('ALL');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [rankFilter, setRankFilter] = useState('ALL');

  // State Quản lý Yêu Cầu Cập Nhật Hồ Sơ
  const [unitRequests, setUnitRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState('');
  const [exportingStaff, setExportingStaff] = useState(false);
  const [requestStatusFilter, setRequestStatusFilter] = useState('ALL'); // ALL, PENDING, APPROVED, REJECTED
  const [requestDetailModalOpen, setRequestDetailModalOpen] = useState(false);
  const [detailRequest, setDetailRequest] = useState(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [reviewAction, setReviewAction] = useState('APPROVED'); // APPROVED hoặc REJECTED
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // State chọn checkbox cán bộ
  const [selectedStaffIds, setSelectedStaffIds] = useState([]);

  // State Mở / Khóa Cổng Chỉnh Sửa Hồ Sơ Có Thời Hạn
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlockTargetMode, setUnlockTargetMode] = useState('SINGLE'); // 'SINGLE' | 'SELECTED' | 'ALL_UNIT'
  const [selectedStaffForUnlock, setSelectedStaffForUnlock] = useState(null);
  const [unlockDays, setUnlockDays] = useState(7);
  const [unlockReason, setUnlockReason] = useState('Cập nhật và rà soát thông tin hồ sơ');
  const [submittingUnlock, setSubmittingUnlock] = useState(false);

  // State Modal Cán Bộ
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Hiển thị thông báo Toast
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // Tải thông tin đơn vị (chỉ chạy khi user hoặc token thay đổi)
  useEffect(() => {
    const effectiveUnitId = user?.unitId;
    if (!effectiveUnitId) return undefined;
    let isMounted = true;

    fetchUnitInfo(effectiveUnitId, token)
      .then((data) => {
        if (isMounted && data) {
          setUnitInfo(data);
        }
      })
      .catch((err) => {
        console.warn('Lỗi khi nạp thông tin đơn vị, dùng dữ liệu mặc định:', err);
        if (isMounted) {
          setUnitInfo({
            unitId: effectiveUnitId,
            unitCode: `DV${String(effectiveUnitId).padStart(2, '0')}`,
            unitName: user?.unitName || `Đơn vị ${effectiveUnitId}`,
            description: 'Quản lý danh sách, hồ sơ trích ngang, bổ nhiệm và theo dõi cán bộ thuộc đơn vị.'
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [user?.unitId, user?.unitName, token]);

  // Tải dữ liệu cán bộ của đơn vị
  const loadData = useCallback(async (targetPage = page, targetSize = size, search = keyword, status = statusFilter) => {
    if (!user?.unitId) {
      setLoading(false);
      setError('Tài khoản chưa được gán đơn vị phụ trách. Liên hệ quản trị hệ thống.');
      return;
    }
    try {
      setLoading(true);
      setError(null);

      const empPage = await fetchUnitEmployees(
        { unitId: user.unitId, page: targetPage, size: targetSize, keyword: search, profileStatus: status },
        token
      );

      if (empPage) {
        setRawEmployees(empPage.content || []);
        const total = empPage.page?.totalElements ?? empPage.totalElements ?? (empPage.content?.length || 0);
        setTotalElements(total);
        const pages = empPage.totalPages ?? empPage.page?.totalPages ?? Math.max(1, Math.ceil(total / targetSize));
        setTotalPages(pages);
      }
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu đơn vị:', err);
      setError(err?.message || 'Không thể nạp dữ liệu cán bộ của đơn vị. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [page, size, keyword, statusFilter, token, user?.unitId]);

  // Tải danh sách yêu cầu cập nhật hồ sơ
  const loadRequests = useCallback(async () => {
    if (!user?.unitId) return;
    try {
      setLoadingRequests(true);
      const reqList = await fetchUnitRequests({ unitId: user.unitId }, token);
      setUnitRequests(Array.isArray(reqList) ? reqList : []);
      setRequestsError('');
    } catch (err) {
      setUnitRequests([]);
      setRequestsError(err?.message || 'Lỗi máy chủ');
    } finally {
      setLoadingRequests(false);
    }
  }, [token, user?.unitId]);

  // Kích hoạt nạp dữ liệu danh sách khi thay đổi bộ lọc hoặc phân trang
  useEffect(() => {
    loadData(page, size, keyword, statusFilter);
  }, [page, size, keyword, statusFilter, loadData]);

  // Kích hoạt nạp yêu cầu cập nhật hồ sơ 1 lần hoặc khi chuyển tab sang REQUESTS
  useEffect(() => {
    if (activeTab === 'REQUESTS' || activeTab === 'STAFF') {
      loadRequests();
    }
  }, [activeTab, loadRequests]);

  // Số lượng yêu cầu đang chờ duyệt (Pending)
  const pendingRequestsCount = useMemo(() => {
    return unitRequests.filter(r => r.requestStatus === 'PENDING').length;
  }, [unitRequests]);

  // Chuẩn hóa danh sách cán bộ
  const employees = useMemo(() => {
    return rawEmployees.map((e, index) => {
      const fullName = e.birthName || e.fullName || 'Cán bộ';
      const staffCode = e.employeeCode || e.staffCode || `CB${String(index + 1).padStart(3, '0')}`;
      const isParty = !!e.partyJoinDate || !!e.isPartyMember;
      const position = e.currentPosition || e.position || 'Cán bộ';
      const rank = e.civilServiceRank || e.civilServantRank || 'Chưa xếp ngạch';
      const education = e.highestQualification || e.educationLevel || 'Chưa cập nhật';
      const specialization = e.mainDuty || e.specialization || 'Chuyên môn đào tạo';
      const idCard = e.identityNumber || e.idCardNumber || '---';

      return {
        id: e.employeeId || e.profileId || index,
        employeeId: e.employeeId || e.profileId,
        raw: e,
        staffCode,
        fullName,
        gender: e.gender || 'Nam',
        dateOfBirth: e.dateOfBirth,
        idCard,
        position,
        rank,
        education,
        specialization,
        isPartyMember: isParty,
        status: e.profileStatus || 'DRAFT',
        isSelf: Boolean(user?.employeeId) && e.employeeId === user.employeeId,
        isEditWindowActive: Boolean(e.isEditWindowActive),
        editWindowUntil: e.editWindowUntil,
        editUnlockReason: e.editUnlockReason,
        remainingDays: e.remainingDays,
        remainingHours: e.remainingHours,
      };
    });
  }, [rawEmployees, user?.employeeId]);

  // Lọc yêu cầu cập nhật theo status
  const filteredRequests = useMemo(() => {
    if (requestStatusFilter === 'ALL') return unitRequests;
    return unitRequests.filter(r => r.requestStatus === requestStatusFilter);
  }, [unitRequests, requestStatusFilter]);

  // Helper parse changes json (tóm tắt 1 mục cho bảng)
  const parseChanges = (jsonString) => {
    if (!jsonString) return null;
    try {
      const parsed = typeof jsonString === 'object' ? jsonString : JSON.parse(jsonString);
      return {
        field: parsed.field || 'Thông tin chung',
        currentValue: parsed.currentValue || '---',
        requestedValue: parsed.requestedValue || '---'
      };
    } catch {
      return { field: 'Nội dung cập nhật', currentValue: '---', requestedValue: jsonString };
    }
  };

  // Helper parse toàn bộ các trường thay đổi cho Modal Xem chi tiết
  const parseAllChanges = (jsonString) => {
    if (!jsonString) return [];
    try {
      const parsed = typeof jsonString === 'object' ? jsonString : JSON.parse(jsonString);
      const items = [];
      if (parsed.field || parsed.requestedValue !== undefined || parsed.currentValue !== undefined) {
        items.push({
          field: parsed.field || 'Thông tin đề xuất',
          currentValue: parsed.currentValue || '---',
          requestedValue: parsed.requestedValue || '---',
        });
      }
      if (Array.isArray(parsed.changes)) {
        parsed.changes.forEach((c) => {
          items.push({
            field: c.field || c.label || 'Thông tin',
            currentValue: c.currentValue || c.oldValue || '---',
            requestedValue: c.requestedValue || c.newValue || '---',
          });
        });
      }
      Object.entries(parsed).forEach(([key, val]) => {
        if (!['field', 'currentValue', 'requestedValue', 'changes', 'data'].includes(key) && val !== null && val !== undefined && String(val).trim() !== '') {
          items.push({
            field: key,
            currentValue: '---',
            requestedValue: typeof val === 'object' ? JSON.stringify(val) : String(val),
          });
        }
      });
      return items;
    } catch {
      return [{ field: 'Nội dung cập nhật', currentValue: '---', requestedValue: String(jsonString) }];
    }
  };

  const isRequestTccbExclusive = (req) => {
    if (!req) return false;
    const changesList = parseAllChanges(req.requestedChanges);
    if (changesList.some((c) => isTccbExclusiveField(c.field))) {
      return true;
    }
    return isTccbExclusiveField(req.requestTitle);
  };

  const handleOpenRequestDetail = (req) => {
    setDetailRequest(req);
    setRequestDetailModalOpen(true);
  };

  // Mở modal duyệt / từ chối yêu cầu
  const handleOpenReviewModal = (req, action) => {
    setSelectedRequest(req);
    setReviewAction(action);
    setReviewComment(action === 'APPROVED' ? 'Đã thẩm định và xác nhận cập nhật vào lý lịch.' : '');
    setReviewModalOpen(true);
  };

  // Gửi duyệt / từ chối
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedRequest) return;
    if (reviewAction === 'REJECTED' && !reviewComment.trim()) {
      showToast('Vui lòng nêu rõ lý do từ chối để thông báo cho cán bộ', 'error');
      return;
    }

    try {
      setSubmittingReview(true);
      await reviewUnitRequest(
        selectedRequest.requestId,
        { status: reviewAction, reviewComment: reviewComment.trim() },
        token
      );

      showToast(
        reviewAction === 'APPROVED'
          ? `Đã phê duyệt yêu cầu của cán bộ "${selectedRequest.requesterName || 'không rõ tên'}"!`
          : `Đã từ chối yêu cầu thành công!`
      );

      setReviewModalOpen(false);
      setRequestDetailModalOpen(false);
      loadRequests();
      loadData(page, size, keyword, statusFilter);
    } catch (err) {
      showToast(err?.message || 'Có lỗi xảy ra khi xử lý yêu cầu', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Handle Search submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setKeyword(searchInput.trim());
    setPage(0);
  };

  // Danh sách Chức vụ & Ngạch động từ danh sách cán bộ đơn vị
  const availablePositions = useMemo(() => {
    const set = new Set(employees.map(e => e.position).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [employees]);

  const availableRanks = useMemo(() => {
    const set = new Set(employees.map(e => e.rank).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [employees]);

  // Filter client-side kết hợp Lọc nhanh + Chức vụ + Ngạch
  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      if (positionFilter !== 'ALL' && e.position !== positionFilter) return false;
      if (rankFilter !== 'ALL' && e.rank !== rankFilter) return false;

      if (quickFilter === 'LANH_DAO') {
        const p = e.position.toLowerCase();
        return p.includes('trưởng') || p.includes('phó') || p.includes('quản lý');
      }
      if (quickFilter === 'GIANG_VIEN') return e.position.toLowerCase().includes('giảng viên');
      if (quickFilter === 'CHUYEN_VIEN') return e.position.toLowerCase().includes('chuyên viên');
      if (quickFilter === 'HANG_II') return e.rank.toLowerCase().includes('hạng ii') || e.rank.toLowerCase().includes('chính');
      if (quickFilter === 'HANG_III') return e.rank.toLowerCase().includes('hạng iii');
      if (quickFilter === 'NU') return e.gender === 'Nữ';
      if (quickFilter === 'DANG_VIEN') return e.isPartyMember;
      if (quickFilter === 'DANG_MO_SUA') return e.isEditWindowActive;
      return true;
    });
  }, [employees, quickFilter, positionFilter, rankFilter]);

  // Thống kê nhanh từ danh sách
  const stats = useMemo(() => {
    const total = totalElements || employees.length;
    const femaleCount = employees.filter(e => e.gender === 'Nữ').length;
    const masterDoctorCount = employees.filter(e => 
      e.education.includes('Thạc sĩ') || 
      e.education.includes('Tiến sĩ') ||
      e.position.includes('Trưởng') ||
      e.position.includes('Phó')
    ).length;
    
    return {
      total,
      femalePercent: total > 0 ? Math.round((femaleCount / (employees.length || 1)) * 100) : 50,
      highDegreePercent: total > 0 ? Math.round((masterDoctorCount / (employees.length || 1)) * 100) : 70,
    };
  }, [employees, totalElements]);

  // Mở modal xem chi tiết Thẻ Hồ Sơ
  const handleViewDetail = (staff) => {
    setSelectedStaff(staff);
    setDetailModalOpen(true);
  };

  // Danh sách ID cán bộ trên trang hiện tại
  const allPageEmployeeIds = useMemo(() => {
    return filteredEmployees.filter(e => !e.isSelf).map(e => e.employeeId).filter(Boolean);
  }, [filteredEmployees]);

  const isAllSelected = useMemo(() => {
    if (allPageEmployeeIds.length === 0) return false;
    return allPageEmployeeIds.every(id => selectedStaffIds.includes(id));
  }, [allPageEmployeeIds, selectedStaffIds]);

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedStaffIds([]);
    } else {
      setSelectedStaffIds(allPageEmployeeIds);
    }
  };

  const handleToggleSelectStaff = (empId) => {
    if (!empId) return;
    setSelectedStaffIds(prev =>
      prev.includes(empId) ? prev.filter(id => id !== empId) : [...prev, empId]
    );
  };

  // Quản lý Mở/Khóa Cổng Chỉnh Sửa Hồ Sơ (Cá nhân / Hàng loạt / Toàn đơn vị)
  const handleOpenUnlockModal = (staff) => {
    setUnlockTargetMode('SINGLE');
    setSelectedStaffForUnlock(staff);
    setUnlockDays(7);
    setUnlockReason(staff.editUnlockReason || 'Cập nhật và rà soát thông tin hồ sơ theo yêu cầu');
    setUnlockModalOpen(true);
  };

  const handleOpenBulkUnlockSelected = () => {
    if (selectedStaffIds.length === 0) return;
    setUnlockTargetMode('SELECTED');
    setSelectedStaffForUnlock(null);
    setUnlockDays(7);
    setUnlockReason('Cập nhật và rà soát thông tin hồ sơ cho các cán bộ đã chọn');
    setUnlockModalOpen(true);
  };

  const handleOpenBulkUnlockAllUnit = () => {
    setUnlockTargetMode('ALL_UNIT');
    setSelectedStaffForUnlock(null);
    setUnlockDays(7);
    setUnlockReason('Mở cổng cập nhật và rà soát hồ sơ cho toàn bộ cán bộ đơn vị');
    setUnlockModalOpen(true);
  };

  const handleConfirmUnlock = async () => {
    setSubmittingUnlock(true);
    try {
      if (unlockTargetMode === 'SINGLE') {
        if (!selectedStaffForUnlock?.employeeId) return;
        const updated = await unlockProfileEdit(
          selectedStaffForUnlock.employeeId,
          { days: unlockDays, reason: unlockReason },
          token
        );
        setRawEmployees(prev =>
          prev.map(item =>
            item.employeeId === selectedStaffForUnlock.employeeId
              ? { ...item, ...updated }
              : item
          )
        );
        showToast(`Đã mở cổng chỉnh sửa cho cán bộ ${selectedStaffForUnlock.fullName} trong ${unlockDays} ngày!`);
      } else if (unlockTargetMode === 'SELECTED') {
        if (selectedStaffIds.length === 0) return;
        const res = await bulkUnlockProfileEdit(
          { employeeIds: selectedStaffIds, days: unlockDays, reason: unlockReason },
          token
        );
        showToast(res?.message || `Đã mở cổng chỉnh sửa cho ${selectedStaffIds.length} cán bộ!`);
        setSelectedStaffIds([]);
        loadData();
      } else if (unlockTargetMode === 'ALL_UNIT') {
        const effectiveUnitId = user?.unitId || unitInfo?.unitId;
        const res = await bulkUnlockProfileEdit(
          { unitId: effectiveUnitId, days: unlockDays, reason: unlockReason },
          token
        );
        showToast(res?.message || `Đã mở cổng chỉnh sửa cho toàn bộ cán bộ đơn vị!`);
        setSelectedStaffIds([]);
        loadData();
      }
      setUnlockModalOpen(false);
    } catch (err) {
      showToast(err?.message || 'Không thể mở cổng chỉnh sửa', 'error');
    } finally {
      setSubmittingUnlock(false);
    }
  };

  const handleLockNow = async () => {
    let confirmMsg = '';
    if (unlockTargetMode === 'SINGLE') {
      if (!selectedStaffForUnlock?.employeeId) return;
      confirmMsg = `Bạn có chắc chắn muốn KHÓA NGAY quyền chỉnh sửa của cán bộ ${selectedStaffForUnlock.fullName}?`;
    } else if (unlockTargetMode === 'SELECTED') {
      if (selectedStaffIds.length === 0) return;
      confirmMsg = `Bạn có chắc chắn muốn KHÓA NGAY quyền chỉnh sửa của ${selectedStaffIds.length} cán bộ đã chọn?`;
    } else if (unlockTargetMode === 'ALL_UNIT') {
      confirmMsg = `Bạn có chắc chắn muốn KHÓA NGAY quyền chỉnh sửa của TOÀN BỘ cán bộ trong đơn vị?`;
    }

    if (!(await confirmDialog(confirmMsg, { danger: true }))) return;

    setSubmittingUnlock(true);
    try {
      if (unlockTargetMode === 'SINGLE') {
        const updated = await lockProfileEdit(selectedStaffForUnlock.employeeId, token);
        setRawEmployees(prev =>
          prev.map(item =>
            item.employeeId === selectedStaffForUnlock.employeeId
              ? { ...item, ...updated }
              : item
          )
        );
        showToast(`Đã khóa quyền chỉnh sửa của cán bộ ${selectedStaffForUnlock.fullName}!`);
      } else if (unlockTargetMode === 'SELECTED') {
        const res = await bulkLockProfileEdit({ employeeIds: selectedStaffIds }, token);
        showToast(res?.message || `Đã khóa quyền chỉnh sửa cho ${selectedStaffIds.length} cán bộ!`);
        setSelectedStaffIds([]);
        loadData();
      } else if (unlockTargetMode === 'ALL_UNIT') {
        const effectiveUnitId = user?.unitId || unitInfo?.unitId;
        const res = await bulkLockProfileEdit({ unitId: effectiveUnitId }, token);
        showToast(res?.message || `Đã khóa quyền chỉnh sửa cho toàn bộ cán bộ đơn vị!`);
        setSelectedStaffIds([]);
        loadData();
      }
      setUnlockModalOpen(false);
    } catch (err) {
      showToast(err?.message || 'Không thể khóa cổng chỉnh sửa', 'error');
    } finally {
      setSubmittingUnlock(false);
    }
  };

  const handleBulkLockSelected = async () => {
    if (selectedStaffIds.length === 0) return;
    if (!(await confirmDialog(`Bạn có chắc chắn muốn KHÓA NGAY quyền chỉnh sửa của ${selectedStaffIds.length} cán bộ đã chọn?`, { danger: true }))) return;
    try {
      const res = await bulkLockProfileEdit({ employeeIds: selectedStaffIds }, token);
      showToast(res?.message || `Đã khóa quyền chỉnh sửa cho ${selectedStaffIds.length} cán bộ!`);
      setSelectedStaffIds([]);
      loadData();
    } catch (err) {
      showToast(err?.message || 'Không thể khóa cổng chỉnh sửa', 'error');
    }
  };

  // Xuất toàn bộ cán bộ của đơn vị, theo từ khóa đang tìm
  const handleExportList = async () => {
    if (!user?.unitId) {
      showToast('Tài khoản chưa được gán đơn vị phụ trách', 'error');
      return;
    }
    setExportingStaff(true);
    try {
      const count = await exportStaffList({
        filters: { unitId: user.unitId, keyword },
        fileName: `Danh_sach_can_bo_${unitInfo?.unitCode || 'DonVi'}.csv`,
        token,
      });
      if (count === 0) showToast('Không có cán bộ nào để xuất', 'error');
      else showToast(`Đã xuất ${count} cán bộ ra file Excel.`);
    } catch (err) {
      showToast('Không xuất được danh sách: ' + (err?.message || 'Lỗi máy chủ'), 'error');
    } finally {
      setExportingStaff(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-gray-800 antialiased">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-16 right-5 z-50 flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2.5 shadow-md">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-blue-700" />
          )}
          <span className="text-[13px] font-medium text-gray-800">{toastMessage.message}</span>
        </div>
      )}

      {/* ==================== 1. TIÊU ĐỀ ĐƠN VỊ GỌN ==================== */}
      <EnterpriseHeader
        title={`${unitInfo?.unitCode || `DV${String(user?.unitId || 1).padStart(2, '0')}`} — ${unitInfo?.unitName || user?.unitName || 'Đơn vị quản lý'}`}
        subtitle={`Trưởng đơn vị: ${user?.fullName || 'Trưởng đơn vị'} (@${user?.username || 'unit_manager'})`}
        actions={
          <>
            <button
              onClick={handleOpenBulkUnlockAllUnit}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition"
              title="Mở cổng chỉnh sửa hồ sơ cho toàn bộ cán bộ trong đơn vị"
            >
              <Unlock className="h-3.5 w-3.5 text-gray-600" />
              <span>Mở cổng đơn vị</span>
            </button>

            <button
              onClick={handleExportList}
              disabled={exportingStaff}
              className="disabled:opacity-50 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition"
              title="Xuất danh sách cán bộ đơn vị ra file CSV/Excel"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-gray-600" />
              <span>{exportingStaff ? 'Đang xuất...' : 'Xuất Excel'}</span>
            </button>

            <button
              onClick={() => {
                loadData(page, size, keyword, statusFilter);
                loadRequests();
              }}
              title="Làm mới dữ liệu"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${(loading || loadingRequests) ? 'animate-spin text-blue-700' : 'text-gray-600'}`} />
              <span>Làm mới</span>
            </button>
          </>
        }
      />

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-2 space-y-1.5">

        {/* ==================== 2. THANH THỐNG KÊ ĐƠN VỊ INLINE ==================== */}
        <StatsBar
          items={[
            { label: 'Tổng nhân sự', value: totalElements, suffix: 'cán bộ', boldValue: true },
            { label: 'Sau đại học', value: `${stats.highDegreePercent}%`, suffix: '(ThS / TS)' },
            { label: 'Tỷ lệ nữ', value: `${stats.femalePercent}%`, suffix: 'cán bộ' },
          ]}
          rightSlot={
            <button
              type="button"
              onClick={() => handleTabChange('REQUESTS', '#requests')}
              className="inline-flex items-center gap-1.5 text-xs hover:underline"
            >
              <span className="text-gray-500">Yêu cầu chờ duyệt:</span>
              <span className={`font-bold tabular-nums ${pendingRequestsCount > 0 ? 'text-rose-700' : 'text-gray-900'}`}>
                {requestsError ? '—' : pendingRequestsCount}
              </span>
              <span className="text-blue-700 font-medium">Kiểm tra →</span>
            </button>
          }
        />

        {/* ==================== 4. TAB 1: DANH SÁCH CÁN BỘ ==================== */}
        {activeTab === 'STAFF' && (
          <StaffTab
            handleSearchSubmit={handleSearchSubmit}
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            size={size}
            setSize={setSize}
            setPage={setPage}
            loadData={loadData}
            keyword={keyword}
            statusFilter={statusFilter}
            setQuickFilter={setQuickFilter}
            quickFilter={quickFilter}
            positionFilter={positionFilter}
            setPositionFilter={setPositionFilter}
            availablePositions={availablePositions}
            rankFilter={rankFilter}
            setRankFilter={setRankFilter}
            availableRanks={availableRanks}
            selectedStaffIds={selectedStaffIds}
            setSelectedStaffIds={setSelectedStaffIds}
            handleOpenBulkUnlockSelected={handleOpenBulkUnlockSelected}
            handleBulkLockSelected={handleBulkLockSelected}
            loading={loading}
            error={error}
            filteredEmployees={filteredEmployees}
            isAllSelected={isAllSelected}
            handleToggleSelectAll={handleToggleSelectAll}
            page={page}
            handleToggleSelectStaff={handleToggleSelectStaff}
            handleViewDetail={handleViewDetail}
            handleOpenUnlockModal={handleOpenUnlockModal}
            employees={employees}
            totalElements={totalElements}
            totalPages={totalPages}
          />
        )}

        {/* ==================== 5. TAB 2: XÉT DUYỆT YÊU CẦU CẬP NHẬT HỒ SƠ ==================== */}
        {activeTab === 'REQUESTS' && (
          <UnitRequestsTab
            unitRequests={unitRequests}
            pendingRequestsCount={pendingRequestsCount}
            setRequestStatusFilter={setRequestStatusFilter}
            requestStatusFilter={requestStatusFilter}
            loadingRequests={loadingRequests}
            requestsError={requestsError}
            filteredRequests={filteredRequests}
            parseChanges={parseChanges}
            handleOpenRequestDetail={handleOpenRequestDetail}
            isRequestTccbExclusive={isRequestTccbExclusive}
            handleOpenReviewModal={handleOpenReviewModal}
          />
        )}

        {/* ==================== 6. TAB 3: ĐÁNH GIÁ & XẾP LOẠI VIÊN CHỨC ==================== */}
        {activeTab === 'EVALUATION' && (
          <UnitEvaluationTab
            onViewStaffDetail={(item) => {
              const fullStaff = employees.find((e) => e.employeeId === item.employeeId) || item;
              handleViewDetail(fullStaff);
            }}
          />
        )}

        {/* ==================== 7. TAB 4: TRỢ LÝ AI & BÁO CÁO CHIẾN LƯỢC ĐƠN VỊ ==================== */}
        {activeTab === 'AI_REPORT' && (
          <UnitAiReportTab />
        )}

      </div>

      {/* ==================== 8. MODAL: XÉT DUYỆT / TỪ CHỐI YÊU CẦU ==================== */}
      {reviewModalOpen && selectedRequest && (
        <ReviewRequestModal
          reviewAction={reviewAction}
          selectedRequest={selectedRequest}
          setReviewModalOpen={setReviewModalOpen}
          handleSubmitReview={handleSubmitReview}
          reviewComment={reviewComment}
          setReviewComment={setReviewComment}
          submittingReview={submittingReview}
        />
      )}

      {/* ==================== 9. MODAL: SƠ YẾU LÝ LỊCH VIÊN CHỨC (MẪU 2C-BNV / HS01) ==================== */}
      <StaffRecordModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        staff={selectedStaff}
        staffList={filteredEmployees}
        onSelectStaff={(nextStaff) => setSelectedStaff(nextStaff)}
        unitName={unitInfo?.unitName || user?.unitName}
      />

      {/* ==================== 8B. MODAL: MỞ / KHÓA CỔNG CHỈNH SỬA HỒ SƠ CÓ THỜI HẠN ==================== */}
      {unlockModalOpen && (
        <UnlockProfileModal
          unlockTargetMode={unlockTargetMode}
          selectedStaffForUnlock={selectedStaffForUnlock}
          selectedStaffIds={selectedStaffIds}
          totalElements={totalElements}
          unitInfo={unitInfo}
          user={user}
          setUnlockModalOpen={setUnlockModalOpen}
          setUnlockDays={setUnlockDays}
          unlockDays={unlockDays}
          unlockReason={unlockReason}
          setUnlockReason={setUnlockReason}
          submittingUnlock={submittingUnlock}
          handleLockNow={handleLockNow}
          handleConfirmUnlock={handleConfirmUnlock}
        />
      )}

      {/* ==================== 10. MODAL: XEM CHI TIẾT YÊU CẦU BỔ SUNG LÝ LỊCH ==================== */}
      {requestDetailModalOpen && detailRequest && (
        <RequestDetailModal
          detailRequest={detailRequest}
          setRequestDetailModalOpen={setRequestDetailModalOpen}
          parseAllChanges={parseAllChanges}
          handleOpenReviewModal={handleOpenReviewModal}
          isRequestTccbExclusive={isRequestTccbExclusive}
        />
      )}
    </div>
  );
}
