package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.request.BulkUnlockProfileEditRequest;
import com.vanthan.congvienchuc.dto.request.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.AuditLog;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.StaleDataException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** Nộp, duyệt, trả lại hồ sơ 2C và ai được đổi trường nào, dùng quyền thật của EmployeeAccess. */
@ExtendWith(MockitoExtension.class)
class ProfileReviewFlowTest {

    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UserEmployeeLinkRepository linkRepository;
    @Mock private AuditLogService auditLogService;
    private EmployeeProfileServiceImpl service;
    private EmployeeAccess access;
    private final List<AuditLog> logs = new ArrayList<>();
    private EmployeeProfile profile;

    private final CustomUserDetails employee = user(1, "CB010", 5, "EMPLOYEE");
    private final CustomUserDetails officer = user(2, "nhansu", null, "HR_OFFICER");
    private final CustomUserDetails manager = user(3, "truongphong", 1, "HR_MANAGER", "UNIT_MANAGER");
    private final CustomUserDetails unitManager = user(4, "CB020", 5, "UNIT_MANAGER", "EMPLOYEE");

    @BeforeEach
    void setUp() {
        access = new EmployeeAccess(linkRepository, profileRepository);
        service = new EmployeeProfileServiceImpl(profileRepository, linkRepository, access, new EmployeeProfileMapper(), auditLogService,
                new ProfileEditTracker(profileRepository, access, auditLogService),
                org.mockito.Mockito.mock(com.vanthan.congvienchuc.repository.UserRepository.class));
        profile = EmployeeProfile.builder().employeeId(10).employeeCode("CB010").unitId(5).birthName("Nguyễn Văn A")
                .dateOfBirth(LocalDate.of(1990, 1, 1)).gender("Nam").birthPlace("Nghệ An").hometown("Nghệ An")
                .permanentAddress("Vinh").identityNumber("040090000001").agencyAssessment("Hoàn thành tốt")
                .staffCategory(StaffCategory.VIEN_CHUC).profileStatus(ProfileStatus.DRAFT).build();
        EmployeeProfile leader = EmployeeProfile.builder().employeeId(20).employeeCode("CB020").unitId(5).birthName("Trưởng").build();
        for (EmployeeProfile item : List.of(profile, leader)) {
            lenient().when(profileRepository.findById(item.getEmployeeId())).thenReturn(Optional.of(item));
            lenient().when(profileRepository.findActiveById(item.getEmployeeId())).thenReturn(Optional.of(item));
            lenient().when(profileRepository.findActiveByIdForUpdate(item.getEmployeeId())).thenReturn(Optional.of(item));
            lenient().when(profileRepository.findByEmployeeCodeIgnoreCaseAndDeletedFalse(item.getEmployeeCode())).thenReturn(Optional.of(item));
        }
        lenient().when(profileRepository.findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(5)).thenReturn(List.of(profile, leader));
        lenient().when(profileRepository.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
        lenient().doAnswer(call -> logs.add(AuditLog.builder().auditLogId((long) logs.size() + 1).userId(call.getArgument(0))
                .actionName(call.getArgument(1)).entityId(call.getArgument(3)).newData(call.getArgument(5)).build()))
                .when(auditLogService).logChange(any(), anyString(), anyString(), anyString(), any(), any(), any());
        lenient().when(auditLogService.findLatest(eq("EmployeeProfile"), eq("10"), anyString())).thenAnswer(call -> logs.stream()
                .filter(log -> log.getActionName().equals(call.getArgument(2)))
                .max(Comparator.comparing(AuditLog::getAuditLogId)));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private static CustomUserDetails user(int id, String username, Integer unitId, String... roleCodes) {
        Set<Role> roles = new HashSet<>();
        for (String code : roleCodes) {
            roles.add(Role.builder().roleId(code.hashCode()).roleCode(code).roleName(code).active(true).build());
        }
        return new CustomUserDetails(User.builder().userId(id).username(username).fullName(username).unitId(unitId).active(true).roles(roles).build());
    }

    private void loginAs(CustomUserDetails user) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(user, null));
    }

    private EmployeeProfileRequest request(String code, Integer unitId) {
        EmployeeProfileRequest request = new EmployeeProfileRequest();
        request.setEmployeeCode(code);
        request.setUnitId(unitId);
        request.setBirthName("Nguyễn Văn B");
        request.setAgencyAssessment("Tự khen");
        return request;
    }

    @Test
    @DisplayName("Loại công chức, viên chức chỉ Phòng TCCB đổi được, và phải có trước khi phê duyệt")
    void staffCategory_ownedByHr() {
        EmployeeProfileRequest request = request("CB010", 5);
        request.setStaffCategory(StaffCategory.CONG_CHUC);

        loginAs(employee);
        assertEquals(StaffCategory.VIEN_CHUC, service.update(10, request).getStaffCategory(), "Cán bộ tự đổi thì bỏ qua");
        loginAs(officer);
        request.setStaffCategory(StaffCategory.CONG_CHUC);
        assertEquals(StaffCategory.CONG_CHUC, service.update(10, request).getStaffCategory());
        assertEquals(StaffCategory.CONG_CHUC, service.update(10, request("CB010", 5)).getStaffCategory(), "Không gửi thì giữ giá trị cũ");
        assertThrows(BadRequestException.class, () -> service.create(request("CB099", 5)));

        profile.setStaffCategory(null);
        profile.setProfileStatus(ProfileStatus.PENDING);
        profile.setBirthPlace("Nghệ An");
        profile.setHometown("Nghệ An");
        profile.setPermanentAddress("Vinh");
        profile.setIdentityNumber("040090000001");
        profile.setGender("Nam");
        profile.setDateOfBirth(LocalDate.of(1990, 1, 1));
        String message = assertThrows(BadRequestException.class, () -> service.approveProfile(10)).getMessage();
        assertTrue(message.contains("công chức hay viên chức"), message);
        profile.setStaffCategory(StaffCategory.CONG_CHUC);
        assertEquals(ProfileStatus.APPROVED, service.approveProfile(10).getProfileStatus());
    }

    @Test
    @DisplayName("Chỉ duyệt được hồ sơ đã nộp và đủ trường bắt buộc")
    void approve_onlyCompletePending() {
        loginAs(officer);
        assertThrows(BadRequestException.class, () -> service.approveProfile(10));

        loginAs(employee);
        service.submitProfile(10);
        loginAs(officer);
        profile.setHometown(null);
        BadRequestException missing = assertThrows(BadRequestException.class, () -> service.approveProfile(10));
        assertTrue(missing.getMessage().contains("Quê quán"));

        profile.setHometown("Nghệ An");
        assertEquals(ProfileStatus.APPROVED, service.approveProfile(10).getProfileStatus());
        assertThrows(BadRequestException.class, () -> service.approveProfile(10));
    }

    @Test
    @DisplayName("Người nộp hộ không tự duyệt, người khác của Phòng TCCB duyệt")
    void approve_notBySubmitter() {
        loginAs(officer);
        service.submitProfile(10);
        assertThrows(ForbiddenException.class, () -> service.approveProfile(10));
        loginAs(manager);
        assertEquals(ProfileStatus.APPROVED, service.approveProfile(10).getProfileStatus());

        // Lần nộp cũ đã duyệt xong, cán bộ tự sửa lại thì người nộp hộ lần trước được duyệt
        profile.setProfileStatus(ProfileStatus.PENDING);
        loginAs(officer);
        assertEquals(ProfileStatus.APPROVED, service.approveProfile(10).getProfileStatus());
    }

    @Test
    @DisplayName("Trả lại phải có lý do, cán bộ đọc được lý do cho tới khi nộp lại")
    void reject_keepsReason() {
        loginAs(employee);
        service.submitProfile(10);
        loginAs(officer);
        assertThrows(BadRequestException.class, () -> service.rejectProfile(10, " "));
        service.rejectProfile(10, "Thiếu bằng thạc sĩ");

        loginAs(employee);
        assertEquals("Thiếu bằng thạc sĩ", service.getById(10).getRejectReason());
        service.submitProfile(10);
        assertNull(service.getById(10).getRejectReason());
    }

    @Test
    @DisplayName("Cán bộ gửi mã, đơn vị, nhận xét cơ quan khác thì hệ thống giữ giá trị cũ")
    void employee_cannotChangeHrValues() {
        loginAs(employee);
        service.update(10, request("HACK", 9));
        assertEquals("Nguyễn Văn B", profile.getBirthName());
        assertEquals("CB010", profile.getEmployeeCode());
        assertEquals(5, profile.getUnitId());
        assertEquals("Hoàn thành tốt", profile.getAgencyAssessment());
    }

    @Test
    @DisplayName("Cán bộ nhân sự sửa hồ sơ nhưng không đổi được đơn vị")
    void staff_cannotMoveUnitByEditing() {
        loginAs(officer);
        EmployeeProfileRequest move = request("CB010", 9);
        assertThrows(BadRequestException.class, () -> service.update(10, move));
        service.update(10, request("CB010", 5));
        assertEquals("Tự khen", profile.getAgencyAssessment());
        assertEquals(5, profile.getUnitId());
    }

    @Test
    @DisplayName("Trưởng đơn vị không tự mở cổng sửa hồ sơ cho mình, kể cả khi mở cả đơn vị")
    void unitManager_cannotUnlockSelf() {
        loginAs(unitManager);
        assertThrows(ForbiddenException.class, () -> service.unlockProfileEdit(20, null));
        service.unlockProfileEdit(10, null);

        service.bulkUnlockProfileEdit(BulkUnlockProfileEditRequest.builder().unitId(5).build());
        verify(profileRepository).bulkUnlockByIds(eq(List.of(10)), any(), eq(4), anyString());
        service.bulkUnlockProfileEdit(BulkUnlockProfileEditRequest.builder().employeeIds(List.of(20)).build());
    }

    @Test
    @DisplayName("Trưởng phòng TCCB kiêm trưởng đơn vị mở cổng được cho đơn vị khác")
    void dualRole_unlocksOtherUnit() {
        loginAs(manager);
        when(profileRepository.bulkUnlockByIds(eq(List.of(10, 20)), any(), eq(3), anyString())).thenReturn(2);
        assertEquals(2, service.bulkUnlockProfileEdit(BulkUnlockProfileEditRequest.builder().unitId(5).build()).getAffectedCount());
        verify(auditLogService).logByCurrentUser(eq("UNLOCK_PROFILE"), eq("EmployeeProfile"), any(), any(), contains("CB010, CB020"));
    }

    /** Cán bộ nhân sự có hồ sơ của chính mình là hồ sơ 10. */
    private void officerOwnsProfile() {
        UserEmployeeLink link = new UserEmployeeLink();
        link.setUserId(2);
        link.setEmployeeId(10);
        lenient().when(linkRepository.findByUserId(2)).thenReturn(Optional.of(link));
        profile.setProfileStatus(ProfileStatus.APPROVED);
        loginAs(officer);
    }

    @Test
    @DisplayName("Cán bộ nhân sự không tự sửa, tự xóa, tự mở cổng hồ sơ đã duyệt của mình")
    void officer_followsSameRulesOnOwnProfile() {
        officerOwnsProfile();
        EmployeeProfileRequest own = request("CB010", 5);
        assertThrows(ForbiddenException.class, () -> service.update(10, own));
        assertThrows(ForbiddenException.class, () -> service.unlockProfileEdit(10, null));
        assertFalse(access.canDelete(10));
        assertEquals("Nguyễn Văn A", profile.getBirthName());

        // Mở cho cả đơn vị thì vẫn trừ hồ sơ của mình
        service.bulkUnlockProfileEdit(BulkUnlockProfileEditRequest.builder().unitId(5).build());
        verify(profileRepository).bulkUnlockByIds(eq(List.of(20)), any(), eq(2), anyString());
        assertTrue(access.canUpdate(20));
        assertTrue(access.canDelete(20));
    }

    @Test
    @DisplayName("Người khác mở cổng thì cán bộ nhân sự sửa được hồ sơ của mình, hồ sơ phải chờ duyệt lại")
    void officer_editsOwnProfileInWindow() {
        officerOwnsProfile();
        profile.setEditWindowUntil(LocalDateTime.now().plusDays(1));
        service.update(10, request("CB010", 5));
        assertEquals("Nguyễn Văn B", profile.getBirthName());
        assertEquals(ProfileStatus.PENDING, profile.getProfileStatus());
        assertEquals("Hoàn thành tốt", profile.getAgencyAssessment(), "Không tự ghi nhận xét của cơ quan cho mình");
        assertThrows(ForbiddenException.class, () -> service.approveProfile(10));
    }

    @Test
    @DisplayName("Form mở trước khi người khác sửa thì không lưu được, mở cổng hay nộp hồ sơ thì không ảnh hưởng")
    void staleForm_isRefused() {
        loginAs(officer);
        EmployeeProfileRequest opened = request("CB010", 5);
        opened.setContentVersion(service.getById(10).getContentVersion());
        service.unlockProfileEdit(10, null);
        assertEquals(opened.getContentVersion(), service.getById(10).getContentVersion());

        profile.setCurrentAddress("Địa chỉ mới đã duyệt");
        assertThrows(StaleDataException.class, () -> service.update(10, opened));
        assertEquals("Địa chỉ mới đã duyệt", profile.getCurrentAddress());
        assertEquals("Nguyễn Văn A", profile.getBirthName());

        opened.setContentVersion(service.getById(10).getContentVersion());
        String saved = service.update(10, opened).getContentVersion();
        assertNotEquals(opened.getContentVersion(), saved);
        assertEquals(saved, service.getById(10).getContentVersion());
    }

    @Test
    @DisplayName("Số có thêm số 0 ở cuối khi đọc lại từ cơ sở dữ liệu vẫn là cùng một phiên bản")
    void version_ignoresNumberScale() {
        loginAs(officer);
        profile.setHeightCm(new BigDecimal("165"));
        String version = service.getById(10).getContentVersion();
        profile.setHeightCm(new BigDecimal("165.00"));
        assertEquals(version, service.getById(10).getContentVersion());
    }

    @Test
    @DisplayName("Sửa hồ sơ thì nhật ký ghi đúng trường đã đổi, lưu mà không đổi gì thì không ghi")
    void update_writesChangedFieldsOnly() {
        loginAs(officer);
        profile.setMainDuty("x".repeat(500));
        EmployeeProfileRequest edit = request("CB010", 5);
        service.update(10, edit);
        ArgumentCaptor<String> before = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> after = ArgumentCaptor.forClass(String.class);
        verify(auditLogService).logByCurrentUser(eq("UPDATE"), eq("EmployeeProfile"), eq("10"), before.capture(), after.capture());
        assertTrue(before.getValue().contains("Họ tên khai sinh: Nguyễn Văn A"), before.getValue());
        assertTrue(after.getValue().contains("Họ tên khai sinh: Nguyễn Văn B"), after.getValue());
        assertTrue(after.getValue().contains("Quê quán: (trống)"), after.getValue());
        assertFalse(after.getValue().contains("Mã cán bộ"), after.getValue());
        assertFalse(before.getValue().contains("x".repeat(201)), "Nội dung dài được rút gọn");

        service.update(10, edit);
        verify(auditLogService, times(1)).logByCurrentUser(eq("UPDATE"), any(), any(), any(), any());
    }

    @Test
    @DisplayName("Lập hồ sơ, mở và đóng cổng đều có nhật ký")
    void createAndEditWindow_areLogged() {
        loginAs(officer);
        EmployeeProfileRequest create = request("CB099", 5);
        create.setStaffCategory(StaffCategory.VIEN_CHUC);
        service.create(create);
        service.unlockProfileEdit(10, null);
        service.lockProfileEdit(10);
        assertEquals(List.of("CREATE", "UNLOCK_PROFILE", "LOCK_PROFILE"), logs.stream().map(AuditLog::getActionName).toList());
        assertTrue(logs.get(0).getNewData().contains("CB099"));
    }

    @Test
    @DisplayName("Trưởng đơn vị chưa có đơn vị thì danh sách hồ sơ trống")
    void list_withoutUnit() {
        loginAs(user(9, "chuagan", null, "UNIT_MANAGER"));
        assertTrue(service.getAll(null, 5, null, PageRequest.of(0, 20)).isEmpty());
        verify(profileRepository, never()).findAll(any(Specification.class), any(Pageable.class));
    }
}
