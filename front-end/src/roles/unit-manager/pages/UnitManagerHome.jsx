import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Users, Search,
  Filter, X, CheckCircle2,
  RefreshCw, ChevronLeft, ChevronRight, AlertCircle,
  Award, Check, FileSpreadsheet,
  FileCheck, Clock, ArrowRight, Sparkles,
  Unlock, Lock, CheckSquare, Building2
} from 'lucide-react';
import { useAuth } from '@/shared/auth/useAuth';
import EnterpriseHeader from '@/shared/components/EnterpriseHeader';
import LoadError from '@/shared/components/LoadError';
import StatsBar from '@/shared/components/StatsBar';
import { TABLE_CLASSES } from '@/shared/components/DataTable';
import { exportStaffList } from '@/roles/hr-manager/utils/exportStaffList';
import StaffRecordModal from '../components/StaffRecordModal';
import UnitEvaluationTab from '../components/UnitEvaluationTab';
import UnitAiReportTab from '../components/UnitAiReportTab';
import {
  fetchUnitEmployees,
  fetchUnitInfo,
  fetchUnitRequests,
  reviewUnitRequest,
  unlockProfileEdit,
  lockProfileEdit,
  bulkUnlockProfileEdit,
  bulkLockProfileEdit,
} from '../api/unitEmployeeApi';

const getInitials = (fullName = '') => {
  if (!fullName) return 'CB';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
};

const isTccbExclusiveField = (field) => {
  if (!field) return false;
  const f = String(field).trim().toLowerCase();
  return (
    f.includes('lương') ||
    f.includes('ngạch') ||
    f.includes('bậc') ||
    f.includes('hệ số') ||
    f.includes('chức vụ') ||
    f.includes('bổ nhiệm') ||
    f.includes('khen thưởng') ||
    f.includes('kỷ luật') ||
    f.includes('cccd') ||
    f.includes('cmnd') ||
    f.includes('tuyển dụng') ||
    f.includes('hợp đồng') ||
    f.includes('họ và tên khai sinh') ||
    f.includes('ngày sinh') ||
    f.includes('giới tính') ||
    f.includes('bhxh') ||
    f.includes('vào đảng')
  );
};

const PROFILE_STATUS_LABELS = {
  DRAFT: 'Bản nháp',
  PENDING: 'Chờ duyệt',
  REJECTED: 'Bị trả lại',
  APPROVED: 'Đã duyệt',
  ACTIVE: 'Đã duyệt',
  INACTIVE: 'Ngừng hoạt động',
};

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
            unitName: user?.unitName || `Đơn Vị ${effectiveUnitId}`,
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

    if (!window.confirm(confirmMsg)) return;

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
    if (!window.confirm(`Bạn có chắc chắn muốn KHÓA NGAY quyền chỉnh sửa của ${selectedStaffIds.length} cán bộ đã chọn?`)) return;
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
        subtitle={`Trưởng đơn vị: ${user?.fullName || 'Trưởng đơn vị'} (@${user?.username || 'unit_manager'}) • Quản lý nhân sự, đánh giá xếp loại & hồ sơ 2C-BNV`}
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

        {/* ==================== 3. SUB-TABS ==================== */}
        <div className="flex items-center border-b border-gray-200 overflow-x-auto gap-0.5">
          <button
            onClick={() => handleTabChange('STAFF', '#staff')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'STAFF'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Danh Sách Cán Bộ ({totalElements})</span>
          </button>

          <button
            onClick={() => handleTabChange('EVALUATION', '#evaluations')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'EVALUATION'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Đánh Giá Thi Đua</span>
          </button>

          <button
            onClick={() => handleTabChange('REQUESTS', '#requests')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'REQUESTS'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Xét Duyệt Bổ Sung Lý Lịch</span>
            {pendingRequestsCount > 0 && (
              <span className="ml-1 px-1 rounded-[2px] text-[10px] bg-rose-700 text-white font-bold tabular-nums">
                {pendingRequestsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => handleTabChange('AI_REPORT', '#ai-report')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'AI_REPORT'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Báo Cáo &amp; Tổng Hợp AI</span>
          </button>
        </div>

        {/* ==================== 4. TAB 1: DANH SÁCH CÁN BỘ ==================== */}
        {activeTab === 'STAFF' && (
          <div className="space-y-2.5">
            {/* Toolbar Tìm kiếm & Lọc nhanh */}
            <div className="border border-gray-200 bg-white px-3 py-2.5 space-y-2">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Tìm kiếm theo họ tên, mã CB, CCCD..."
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

                {/* Chọn số dòng hiển thị */}
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span>Hiển thị:</span>
                  <select
                    value={size}
                    onChange={(e) => {
                      const newSize = Number(e.target.value);
                      setSize(newSize);
                      setPage(0);
                      loadData(0, newSize, keyword, statusFilter);
                    }}
                    className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 focus:outline-none focus:border-blue-700"
                  >
                    <option value={10}>10 cán bộ/trang</option>
                    <option value={25}>25 cán bộ/trang</option>
                    <option value={50}>50 cán bộ/trang</option>
                    <option value={100}>100 cán bộ/trang</option>
                  </select>
                </div>
              </div>

              {/* Lọc nhanh theo chức vụ, ngạch & nhóm đối tượng */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pt-2 border-t border-gray-200">
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
                  <span className="text-[11px] font-medium text-gray-400 flex items-center gap-1 shrink-0 mr-1">
                    <Filter className="h-3 w-3" /> Lọc nhanh:
                  </span>
                  {[
                    { id: 'ALL', label: 'Tất cả' },
                    { id: 'LANH_DAO', label: 'Lãnh đạo' },
                    { id: 'GIANG_VIEN', label: 'Giảng viên' },
                    { id: 'CHUYEN_VIEN', label: 'Chuyên viên' },
                    { id: 'HANG_II', label: 'Ngạch Hạng II' },
                    { id: 'HANG_III', label: 'Ngạch Hạng III' },
                    { id: 'DANG_VIEN', label: 'Đảng viên' },
                    { id: 'NU', label: 'Nữ' },
                    { id: 'DANG_MO_SUA', label: 'Đang mở sửa' },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setQuickFilter(tab.id)}
                      className={`px-2 py-0.5 rounded-md text-[11.5px] font-medium transition shrink-0 ${
                        quickFilter === tab.id
                          ? 'bg-blue-700 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Bộ lọc chuyên sâu theo Chức vụ & Ngạch */}
                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                  <select
                    value={positionFilter}
                    onChange={(e) => setPositionFilter(e.target.value)}
                    aria-label="Lọc theo chức vụ"
                    className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 focus:border-blue-700 focus:outline-none"
                  >
                    <option value="ALL">Chức vụ: Tất cả</option>
                    {availablePositions.map((pos) => (
                      <option key={pos} value={pos}>{pos}</option>
                    ))}
                  </select>

                  <select
                    value={rankFilter}
                    onChange={(e) => setRankFilter(e.target.value)}
                    aria-label="Lọc theo ngạch"
                    className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 focus:border-blue-700 focus:outline-none"
                  >
                    <option value="ALL">Ngạch: Tất cả</option>
                    {availableRanks.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>

                  {(quickFilter !== 'ALL' || positionFilter !== 'ALL' || rankFilter !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuickFilter('ALL');
                        setPositionFilter('ALL');
                        setRankFilter('ALL');
                      }}
                      className="text-xs font-medium text-rose-700 hover:underline px-1.5"
                    >
                      Xóa lọc
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Thanh thao tác hàng loạt khi có cán bộ được chọn */}
            {selectedStaffIds.length > 0 && (
              <div className="flex items-center justify-between gap-3 border border-gray-300 bg-gray-50 px-3.5 py-2 text-xs">
                <div className="flex items-center gap-2 text-gray-900 font-medium">
                  <CheckSquare className="h-4 w-4 text-blue-700" />
                  <span>Đã chọn <strong className="text-blue-700">{selectedStaffIds.length}</strong> cán bộ</span>
                  <button
                    type="button"
                    onClick={() => setSelectedStaffIds([])}
                    className="ml-2 text-xs text-blue-700 hover:underline"
                  >
                    Bỏ chọn
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenBulkUnlockSelected}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-800 transition"
                  >
                    <Unlock className="h-3 w-3" />
                    <span>Mở cổng ({selectedStaffIds.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkLockSelected}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 transition"
                  >
                    <Lock className="h-3 w-3" />
                    <span>Khóa cổng ({selectedStaffIds.length})</span>
                  </button>
                </div>
              </div>
            )}

            {/* Bảng Cán Bộ */}
            <div className="bg-white border border-gray-200">
              {loading ? (
                <div className="py-12 text-center">
                  <RefreshCw className="mx-auto h-5 w-5 animate-spin text-blue-700 mb-2" />
                  <p className="text-xs text-gray-500">Đang tải danh sách cán bộ...</p>
                </div>
              ) : error ? (
                <div className="p-8 text-center">
                  <AlertCircle className="mx-auto h-8 w-8 text-rose-600 mb-2" />
                  <p className="text-xs font-semibold text-gray-800">{error}</p>
                  <button
                    onClick={() => loadData(0, size)}
                    className="mt-3 rounded-md bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800"
                  >
                    Thử lại
                  </button>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  Không tìm thấy cán bộ phù hợp.
                </div>
              ) : (
                <div className="overflow-x-auto lg:overflow-visible">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className="px-2.5 py-2 w-9 text-center border-r border-gray-200">
                          <input
                            type="checkbox"
                            checked={isAllSelected}
                            onChange={handleToggleSelectAll}
                            className="h-3.5 w-3.5 rounded border-gray-300 text-blue-700 focus:ring-blue-700 cursor-pointer"
                            title="Chọn tất cả cán bộ trên trang này"
                          />
                        </th>
                        <th className="px-2.5 py-2 w-11 text-center border-r border-gray-200">STT</th>
                        <th className={TABLE_CLASSES.th}>Cán Bộ / Nhân Sự</th>
                        <th className={TABLE_CLASSES.th}>Chức Vụ &amp; Ngạch</th>
                        <th className={TABLE_CLASSES.th}>Trình Độ &amp; Chuyên Môn</th>
                        <th className={TABLE_CLASSES.th}>CCCD Định Danh</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Trạng Thái</th>
                        <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {filteredEmployees.map((staff, idx) => {
                        const stt = page * size + idx + 1;
                        const initials = getInitials(staff.fullName);

                        return (
                          <tr
                            key={staff.id || staff.staffCode || idx}
                            className={`transition-colors ${selectedStaffIds.includes(staff.employeeId) ? 'bg-gray-100/80' : 'hover:bg-gray-50'}`}
                          >
                            <td className="px-2.5 py-2 text-center border-r border-gray-200">
                              <input
                                type="checkbox"
                                checked={selectedStaffIds.includes(staff.employeeId)}
                                disabled={staff.isSelf}
                                onChange={() => handleToggleSelectStaff(staff.employeeId)}
                                className="h-3.5 w-3.5 rounded border-gray-300 text-blue-700 focus:ring-blue-700 cursor-pointer"
                              />
                            </td>
                            <td className="px-2.5 py-2 text-center text-xs text-gray-500 font-mono tabular-nums border-r border-gray-200">
                              {stt}
                            </td>

                            <td className={TABLE_CLASSES.td}>
                              <div className="flex items-center gap-2">
                                <div className="h-6 w-6 shrink-0 rounded-sm flex items-center justify-center font-semibold text-[10px] bg-gray-100 border border-gray-300 text-gray-700">
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      onClick={() => handleViewDetail(staff)}
                                      className="font-medium text-gray-900 hover:text-blue-700 hover:underline truncate text-left"
                                    >
                                      {staff.fullName}
                                    </button>
                                    {staff.isPartyMember && (
                                      <span className="rounded-sm bg-gray-100 px-1 py-0 text-[10px] font-medium text-gray-700 border border-gray-300" title="Đảng viên">
                                        ĐV
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
                                    <span className="font-mono">{staff.staffCode}</span>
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

                            <td className={`${TABLE_CLASSES.td} text-xs`}>
                              <p className="font-medium text-gray-800">{staff.position}</p>
                              <span className="text-[11px] text-gray-500">{staff.rank}</span>
                            </td>

                            <td className={`${TABLE_CLASSES.td} text-xs`}>
                              <span className="font-medium text-gray-800">{staff.education}</span>
                              <p className="text-[11px] text-gray-500 truncate max-w-[200px]" title={staff.specialization}>
                                {staff.specialization}
                              </p>
                            </td>

                            <td className={`${TABLE_CLASSES.td} font-mono text-xs text-gray-700 tabular-nums`}>
                              {staff.idCard}
                            </td>

                            <td className={`${TABLE_CLASSES.td} text-center`}>
                              {staff.isEditWindowActive ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenUnlockModal(staff)}
                                  className="inline-block px-1.5 py-0 rounded-sm bg-amber-50 text-[11px] font-medium text-amber-800 border border-amber-300 leading-5 hover:bg-amber-100"
                                  title={`Thời hạn mở: ${staff.editWindowUntil ? new Date(staff.editWindowUntil).toLocaleString('vi-VN') : ''}\nLý do: ${staff.editUnlockReason || '---'}`}
                                >
                                  Mở sửa ({staff.remainingDays > 0 ? `${staff.remainingDays}d` : `${staff.remainingHours || 0}h`})
                                </button>
                              ) : (
                                <span className="inline-block px-1.5 py-0 rounded-sm bg-gray-100 text-[11px] font-medium text-gray-700 border border-gray-300 leading-5">
                                  {PROFILE_STATUS_LABELS[staff.status] || PROFILE_STATUS_LABELS.DRAFT}
                                </span>
                              )}
                            </td>

                            <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                              <div className="flex items-center justify-center gap-1.5 relative text-xs whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleViewDetail(staff)}
                                  className="text-blue-700 hover:underline"
                                >
                                  Xem
                                </button>
                                <span className="text-gray-300">/</span>
                                {staff.isSelf ? (
                                  <span className="text-gray-500" title="Phòng TCCB mở cổng sửa hồ sơ cho trưởng đơn vị">
                                    TCCB mở
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenUnlockModal(staff)}
                                    className="text-blue-700 hover:underline"
                                  >
                                    {staff.isEditWindowActive ? 'Khóa' : 'Mở khóa'}
                                  </button>
                                )}

                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Phân trang */}
              <div className="flex flex-col sm:flex-row items-center justify-between border-t border-gray-200 bg-gray-50 px-3 py-2 gap-2 text-xs text-gray-600 tabular-nums">
                <div>
                  Hiển thị <strong className="text-gray-800">{employees.length > 0 ? page * size + 1 : 0}</strong>–<strong className="text-gray-800">{Math.min((page + 1) * size, totalElements)}</strong> / <strong className="text-gray-800">{totalElements}</strong> cán bộ
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 font-medium text-gray-700">
                    {page + 1} / {totalPages || 1}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 5. TAB 2: XÉT DUYỆT YÊU CẦU CẬP NHẬT HỒ SƠ ==================== */}
        {activeTab === 'REQUESTS' && (
          <div className="space-y-2.5">
            <div className="border border-gray-200 bg-white px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-gray-700 mr-1">Trạng thái:</span>
                {[
                  { id: 'ALL', label: `Tất cả (${unitRequests.length})` },
                  { id: 'PENDING', label: `Chờ duyệt (${pendingRequestsCount})` },
                  { id: 'APPROVED', label: 'Đã duyệt' },
                  { id: 'REJECTED', label: 'Đã từ chối' }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => setRequestStatusFilter(item.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      requestStatusFilter === item.id
                        ? 'bg-blue-700 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <span className="text-xs text-gray-500">
                Thẩm quyền: <span className="font-medium text-gray-700">Trưởng đơn vị xác nhận bước 1</span>
              </span>
            </div>

            <div className={TABLE_CLASSES.wrapper}>
              {loadingRequests ? (
                <div className="py-12 text-center">
                  <RefreshCw className="mx-auto h-5 w-5 animate-spin text-blue-700 mb-2" />
                  <p className="text-xs text-gray-500">Đang kiểm tra danh sách yêu cầu cập nhật hồ sơ...</p>
                </div>
              ) : requestsError ? (
                <LoadError what="yêu cầu cập nhật hồ sơ" message={requestsError} />
              ) : filteredRequests.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  Không có yêu cầu nào cần xử lý.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className={`${TABLE_CLASSES.th} w-14 text-center`}>Mã YC</th>
                        <th className={TABLE_CLASSES.th}>Cán Bộ Đề Nghị</th>
                        <th className={TABLE_CLASSES.th}>Nội Dung Đề Xuất</th>
                        <th className={TABLE_CLASSES.th}>Đối Chiếu (Cũ → Mới)</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Trạng Thái</th>
                        <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {filteredRequests.map((req) => {
                        const changes = parseChanges(req.requestedChanges);
                        const isPending = req.requestStatus === 'PENDING';
                        const isApproved = req.requestStatus === 'APPROVED';
                        const isRejected = req.requestStatus === 'REJECTED';

                        return (
                          <tr key={req.requestId} className={TABLE_CLASSES.tr}>
                            <td className={`${TABLE_CLASSES.td} text-center text-xs font-mono text-gray-500 tabular-nums`}>
                              #{req.requestId}
                            </td>

                            <td className={TABLE_CLASSES.td}>
                              <p className="font-medium text-gray-900">
                                {req.requesterName || `CB${String(req.employeeId || '').padStart(3, '0')}`}
                              </p>
                              <span className="text-[11px] text-gray-400">
                                {req.createdAt ? new Date(req.createdAt).toLocaleString('vi-VN') : '---'}
                              </span>
                            </td>

                            <td className={TABLE_CLASSES.td}>
                              <button
                                type="button"
                                onClick={() => handleOpenRequestDetail(req)}
                                className="font-medium text-gray-900 hover:text-blue-700 hover:underline text-left"
                              >
                                {req.requestTitle || 'Đề nghị bổ sung thông tin'}
                              </button>
                              {req.requestDescription && (
                                <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2 max-w-xs">
                                  {req.requestDescription}
                                </p>
                              )}
                            </td>

                            <td className={`${TABLE_CLASSES.td} text-xs`}>
                              {changes ? (
                                <div className="space-y-0.5">
                                  <span className="font-medium text-gray-700 block">
                                    {changes.field}
                                  </span>
                                  <div className="flex items-center gap-1.5 text-[11px]">
                                    <span className="line-through text-gray-400 truncate max-w-[120px]">
                                      {changes.currentValue}
                                    </span>
                                    <ArrowRight className="h-3 w-3 text-gray-400 shrink-0" />
                                    <span className="text-gray-900 font-medium truncate max-w-[140px]">
                                      {changes.requestedValue}
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-gray-400">---</span>
                              )}
                            </td>

                            <td className={`${TABLE_CLASSES.td} text-center`}>
                              <span
                                className={`inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium border leading-5 ${
                                  isApproved
                                    ? 'bg-gray-800 text-white border-gray-800'
                                    : isRejected
                                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                                    : 'bg-amber-50 text-amber-800 border-amber-300'
                                }`}
                              >
                                {isPending ? 'Chờ duyệt' : isApproved ? 'Đã duyệt' : isRejected ? 'Từ chối' : req.requestStatus}
                              </span>
                            </td>

                            <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleOpenRequestDetail(req)}
                                  className="text-xs text-blue-700 hover:underline px-1"
                                >
                                  Xem chi tiết
                                </button>

                                {isPending && (
                                  <>
                                    {isRequestTccbExclusive(req) ? (
                                      <span
                                        title="Thay đổi Lương, Chức vụ, CCCD, Khen thưởng/Kỷ luật hoặc Tuyển dụng thuộc thẩm quyền phê duyệt của Phòng TCCB"
                                        className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                                      >
                                        Thẩm quyền TCCB
                                      </span>
                                    ) : (
                                      <button
                                        onClick={() => handleOpenReviewModal(req, 'APPROVED')}
                                        className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2 py-0.5 text-xs font-medium text-white hover:bg-blue-800 transition"
                                      >
                                        <Check className="h-3 w-3" />
                                        <span>Duyệt</span>
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleOpenReviewModal(req, 'REJECTED')}
                                      className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white px-2 py-0.5 text-xs font-medium text-rose-700 hover:bg-rose-50 transition"
                                    >
                                      <X className="h-3 w-3" />
                                      <span>Từ chối</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl border border-slate-200 animate-in zoom-in-95">
            {/* Header */}
            <div className={`flex items-center justify-between border-b px-6 py-4 ${
              reviewAction === 'APPROVED' ? 'bg-emerald-50/80 border-emerald-100' : 'bg-rose-50/80 border-rose-100'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg text-white font-bold ${
                  reviewAction === 'APPROVED' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}>
                  {reviewAction === 'APPROVED' ? <Check className="h-5 w-5 stroke-[3]" /> : <X className="h-5 w-5 stroke-[3]" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {reviewAction === 'APPROVED' ? 'Phê Duyệt Đề Nghị Cập Nhật Hồ Sơ' : 'Từ Chối Đề Nghị Cập Nhật'}
                  </h3>
                  <p className="text-xs text-slate-500">Mã yêu cầu: #{selectedRequest.requestId}</p>
                </div>
              </div>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form review */}
            <form onSubmit={handleSubmitReview} className="p-6 space-y-4">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-2 text-xs">
                <p><span className="font-semibold text-slate-600">Cán bộ đề nghị:</span> <span className="font-bold text-slate-900 text-sm">{selectedRequest.requesterName}</span></p>
                <p><span className="font-semibold text-slate-600">Tiêu đề:</span> <span className="font-medium text-slate-800">{selectedRequest.requestTitle}</span></p>
                {selectedRequest.requestDescription && (
                  <p><span className="font-semibold text-slate-600">Giải trình:</span> <span className="italic text-slate-700">"{selectedRequest.requestDescription}"</span></p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {reviewAction === 'APPROVED' ? 'Ý kiến phê duyệt của Trưởng đơn vị:' : 'Lý do từ chối (bắt buộc để gửi cán bộ): *'}
                </label>
                <textarea
                  rows={3}
                  required={reviewAction === 'REJECTED'}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={
                    reviewAction === 'APPROVED'
                      ? 'Nhập ý kiến thẩm định (VD: Đã đối chiếu văn bằng gốc hợp lệ, đồng ý cập nhật)...'
                      : 'Nêu rõ lý do từ chối (VD: Bản scan văn bằng bị mờ, cần bổ sung bản công chứng)...'
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                />
              </div>

              {reviewAction === 'APPROVED' && (
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50 text-emerald-800 text-xs border border-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>Sau khi phê duyệt, dữ liệu mới sẽ được cập nhật trực tiếp vào hồ sơ lý lịch.</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-xs transition disabled:opacity-50 ${
                    reviewAction === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submittingReview && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  <span>{reviewAction === 'APPROVED' ? 'Xác Nhận Phê Duyệt' : 'Xác Nhận Từ Chối'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl ${
                  unlockTargetMode === 'SINGLE' && selectedStaffForUnlock?.isEditWindowActive
                    ? 'bg-amber-100 text-amber-700'
                    : unlockTargetMode === 'ALL_UNIT'
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {unlockTargetMode === 'SINGLE' && selectedStaffForUnlock?.isEditWindowActive ? (
                    <Lock className="h-5 w-5" />
                  ) : (
                    <Unlock className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {unlockTargetMode === 'SINGLE'
                      ? (selectedStaffForUnlock?.isEditWindowActive ? 'Quản lý cổng chỉnh sửa hồ sơ' : 'Mở cổng chỉnh sửa hồ sơ có thời hạn')
                      : unlockTargetMode === 'SELECTED'
                      ? `Mở cổng chỉnh sửa (${selectedStaffIds.length} cán bộ đã chọn)`
                      : `Mở cổng chỉnh sửa TOÀN BỘ ĐƠN VỊ`}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {unlockTargetMode === 'SINGLE'
                      ? `Cán bộ: ${selectedStaffForUnlock?.fullName || '---'} (${selectedStaffForUnlock?.staffCode || '---'})`
                      : unlockTargetMode === 'SELECTED'
                      ? `Áp dụng cho ${selectedStaffIds.length} cán bộ đang được chọn trong danh sách`
                      : `Áp dụng cho toàn bộ ${totalElements} cán bộ thuộc ${unitInfo?.unitName || user?.unitName || 'đơn vị'}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setUnlockModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {unlockTargetMode === 'SINGLE' && selectedStaffForUnlock?.isEditWindowActive ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <Clock className="h-4 w-4 text-amber-600 animate-spin" />
                    Cổng chỉnh sửa hiện đang MỞ
                  </div>
                  <p className="mt-1">
                    Thời hạn đến: <strong>{new Date(selectedStaffForUnlock.editWindowUntil).toLocaleString('vi-VN')}</strong>
                    {selectedStaffForUnlock.remainingDays > 0 ? ` (Còn ${selectedStaffForUnlock.remainingDays} ngày)` : ` (Còn ${selectedStaffForUnlock.remainingHours || 0} giờ)`}.
                  </p>
                  {selectedStaffForUnlock.editUnlockReason && (
                    <p className="mt-0.5 text-slate-600">Lý do: &quot;{selectedStaffForUnlock.editUnlockReason}&quot;</p>
                  )}
                  <p className="mt-2 text-[11px] text-amber-800">
                    Bạn có thể gia hạn thêm thời gian hoặc chủ động KHÓA NGAY bên dưới.
                  </p>
                </div>
              ) : unlockTargetMode === 'ALL_UNIT' ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <Building2 className="h-4 w-4 text-amber-700" />
                    Chế độ áp dụng toàn bộ đơn vị
                  </div>
                  <p className="mt-1">
                    Hệ thống sẽ mở cổng chỉnh sửa cho <strong>cán bộ</strong> trong {unitInfo?.unitName || user?.unitName}, trừ hồ sơ của chính bạn. Cán bộ sẽ có thể tự bổ sung lý lịch, cập nhật văn bằng và thông tin trong thời hạn quy định.
                  </p>
                </div>
              ) : unlockTargetMode === 'SELECTED' ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-3.5 text-xs text-blue-900">
                  <div className="flex items-center gap-2 font-bold text-blue-950">
                    <CheckSquare className="h-4 w-4 text-blue-700" />
                    Chế độ áp dụng cho cán bộ đã chọn ({selectedStaffIds.length} người)
                  </div>
                  <p className="mt-1">
                    Chỉ những cán bộ đang được tích chọn mới được mở cổng chỉnh sửa hồ sơ.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs text-blue-800">
                  Hồ sơ sau khi được duyệt sẽ khóa chỉnh sửa để đảm bảo tính pháp lý. Khi mở quyền này, cán bộ có thể trực tiếp cập nhật, bổ sung các thông tin trong hồ sơ. Sau khi hết thời hạn, hệ thống sẽ tự động khóa lại.
                </div>
              )}

              {/* Chọn số ngày hoặc thời hạn */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Thời hạn mở quyền chỉnh sửa
                </label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {[3, 7, 14, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setUnlockDays(d)}
                      className={`py-2 text-xs font-semibold rounded-lg border transition ${
                        unlockDays === d
                          ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {d} ngày
                    </button>
                  ))}
                </div>
              </div>

              {/* Lý do mở quyền */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Lý do mở quyền chỉnh sửa
                </label>
                <input
                  type="text"
                  value={unlockReason}
                  onChange={(e) => setUnlockReason(e.target.value)}
                  placeholder="Ví dụ: Cập nhật bằng cấp, rà soát hồ sơ theo yêu cầu..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
              {unlockTargetMode === 'SINGLE' && selectedStaffForUnlock?.isEditWindowActive ? (
                <button
                  type="button"
                  disabled={submittingUnlock}
                  onClick={handleLockNow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                >
                  <Lock className="h-4 w-4" />
                  {submittingUnlock ? 'Đang khóa...' : 'Khóa cổng ngay'}
                </button>
              ) : unlockTargetMode === 'ALL_UNIT' ? (
                <button
                  type="button"
                  disabled={submittingUnlock}
                  onClick={handleLockNow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                  title="Khóa ngay quyền sửa của toàn bộ đơn vị"
                >
                  <Lock className="h-4 w-4" />
                  {submittingUnlock ? 'Đang khóa...' : 'Khóa toàn đơn vị'}
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submittingUnlock}
                  onClick={() => setUnlockModalOpen(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={submittingUnlock}
                  onClick={handleConfirmUnlock}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-sm transition"
                >
                  <Unlock className="h-4 w-4" />
                  {submittingUnlock
                    ? 'Đang xử lý...'
                    : unlockTargetMode === 'SINGLE'
                    ? (selectedStaffForUnlock?.isEditWindowActive ? 'Cập nhật thời hạn' : `Mở quyền (${unlockDays} ngày)`)
                    : `Xác nhận mở (${unlockDays} ngày)`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 10. MODAL: XEM CHI TIẾT YÊU CẦU BỔ SUNG LÝ LỊCH ==================== */}
      {requestDetailModalOpen && detailRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 animate-in zoom-in-95">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/90 px-6 py-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                  <FileCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      Chi Tiết Đề Nghị Bổ Sung Lý Lịch #{detailRequest.requestId}
                    </h3>
                    {detailRequest.requestStatus === 'PENDING' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                        Chờ duyệt
                      </span>
                    ) : detailRequest.requestStatus === 'APPROVED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                        Đã duyệt
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 border border-rose-200">
                        Từ chối
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Cán bộ đề nghị: <strong className="text-slate-700">{detailRequest.requesterName || `CB${String(detailRequest.employeeId || '').padStart(3, '0')}`}</strong>
                    {detailRequest.createdAt && ` • Gửi lúc ${new Date(detailRequest.createdAt).toLocaleString('vi-VN')}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRequestDetailModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              {/* Tiêu đề & Giải trình đầy đủ */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Nội dung đề xuất
                </div>
                <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                  {detailRequest.requestTitle || 'Đề nghị bổ sung thông tin lý lịch'}
                </h4>
                <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap bg-white p-3 rounded-lg border border-slate-200/70">
                  {detailRequest.requestDescription || 'Không có mô tả giải trình bổ sung.'}
                </div>
              </div>

              {/* Đối chiếu thay đổi đầy đủ (Full Visual Diff) */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Bảng đối chiếu dữ liệu chi tiết (Hiện tại → Đề xuất mới)
                </div>

                {parseAllChanges(detailRequest.requestedChanges).length === 0 ? (
                  <div className="rounded-xl border border-slate-200 p-4 text-xs text-slate-500 text-center">
                    Không có dữ liệu đối chiếu trường cụ thể.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {parseAllChanges(detailRequest.requestedChanges).map((diff, i) => (
                      <div key={i} className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                        <div className="bg-blue-50/70 px-3.5 py-2 border-b border-blue-100 text-xs font-bold text-blue-800 uppercase tracking-wide">
                          Mục thay đổi: {diff.field}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                          <div className="p-3.5 bg-slate-50/50">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                              Giá trị hiện tại trong hồ sơ
                            </span>
                            <p className="text-xs sm:text-sm text-slate-600 line-through break-words whitespace-pre-wrap">
                              {diff.currentValue}
                            </p>
                          </div>
                          <div className="p-3.5 bg-emerald-50/30">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block mb-1">
                              Thông tin đề xuất cập nhật mới
                            </span>
                            <p className="text-xs sm:text-sm font-semibold text-emerald-800 break-words whitespace-pre-wrap">
                              {diff.requestedValue}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Kết quả thẩm định (nếu đã duyệt / từ chối) */}
              {detailRequest.requestStatus !== 'PENDING' && (
                <div className={`rounded-xl border p-4 space-y-1.5 text-xs ${
                  detailRequest.requestStatus === 'APPROVED'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50/70 border-rose-200 text-rose-900'
                }`}>
                  <div className="font-bold uppercase tracking-wider text-[11px]">
                    Thông tin xử lý / Thẩm định
                  </div>
                  <p>
                    Người xử lý: <strong>{detailRequest.reviewerName || 'Trưởng đơn vị'}</strong>
                    {detailRequest.reviewedAt && ` • Ngày ${new Date(detailRequest.reviewedAt).toLocaleString('vi-VN')}`}
                  </p>
                  {detailRequest.reviewComment && (
                    <p className="italic pt-1">Ý kiến: "{detailRequest.reviewComment}"</p>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 shrink-0">
              <button
                type="button"
                onClick={() => setRequestDetailModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Đóng lại
              </button>

              {detailRequest.requestStatus === 'PENDING' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenReviewModal(detailRequest, 'REJECTED')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                  >
                    <X className="h-4 w-4" />
                    <span>Từ chối</span>
                  </button>
                  {isRequestTccbExclusive(detailRequest) ? (
                    <span
                      title="Thay đổi Lương, Chức vụ, CCCD, Khen thưởng/Kỷ luật hoặc Tuyển dụng thuộc thẩm quyền phê duyệt của Phòng TCCB"
                      className="inline-flex items-center rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800"
                    >
                      Thuộc thẩm quyền duyệt của TCCB
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenReviewModal(detailRequest, 'APPROVED')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition"
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                      <span>Phê duyệt cập nhật</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
