package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.request.TransferEmployeeRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.entity.WorkHistory;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.RoleRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.repository.WorkHistoryRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Điều chuyển: kiểm tra quyết định, đồng bộ tài khoản và quá trình công tác. */
@ExtendWith(MockitoExtension.class)
class EmployeeTransferTest {

    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private UserRepository userRepository;
    @Mock private WorkHistoryRepository workRepository;
    @Mock private UserEmployeeLinkRepository linkRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private AuditLogService auditLogService;
    @Mock private EmployeeAccess employeeAccess;
    private HrManagerServiceImpl service;
    private EmployeeProfile profile;
    private User account;
    private final List<WorkHistory> works = new ArrayList<>();

    @Test
    void separationHidesProfileAndLocksAccount() {
        String message = service.separateEmployee(com.vanthan.congvienchuc.dto.request.SeparateEmployeeRequest.builder()
                .employeeId(10).leaveType("RETIRED").leaveDate(java.time.LocalDate.of(2026, 1, 5))
                .decisionNumber("12/QĐ").build());

        assertTrue(profile.isDeleted());
        assertEquals("RETIRED", profile.getLeaveType());
        org.junit.jupiter.api.Assertions.assertFalse(account.isActive());
        assertTrue(message.contains("đã bị khóa"));
    }

    @Test
    void separationCannotBeDatedInTheFuture() {
        var request = com.vanthan.congvienchuc.dto.request.SeparateEmployeeRequest.builder()
                .employeeId(10).leaveType("RESIGNED").leaveDate(java.time.LocalDate.now().plusDays(1))
                .decisionNumber("12/QĐ").build();

        assertThrows(BadRequestException.class, () -> service.separateEmployee(request));
        assertTrue(account.isActive());
    }

    @BeforeEach
    void setUp() {
        service = new HrManagerServiceImpl(profileRepository, unitRepository, userRepository, null, null, workRepository,
                linkRepository, roleRepository, auditLogService, null, employeeAccess, null, null);
        profile = EmployeeProfile.builder().employeeId(10).employeeCode("CB010").birthName("Nguyễn Văn A").unitId(1)
                .currentPosition("Giảng viên").build();
        Set<Role> roles = new HashSet<>(Set.of(role("UNIT_MANAGER"), role("EMPLOYEE")));
        account = User.builder().userId(50).username("CB010").fullName("A").unitId(1).active(true).roles(roles).build();
        UserEmployeeLink link = new UserEmployeeLink();
        link.setUserId(50);
        link.setEmployeeId(10);
        lenient().when(profileRepository.findActiveById(10)).thenReturn(Optional.of(profile));
        lenient().when(unitRepository.findById(1)).thenReturn(Optional.of(Unit.builder().unitId(1).unitName("Khoa Luật").isActive(true).build()));
        lenient().when(unitRepository.findById(2)).thenReturn(Optional.of(Unit.builder().unitId(2).unitName("Khoa CNTT").isActive(true).build()));
        lenient().when(workRepository.findByEmployeeId(10)).thenReturn(works);
        lenient().when(linkRepository.findByEmployeeId(10)).thenReturn(Optional.of(link));
        lenient().when(userRepository.findById(50)).thenReturn(Optional.of(account));
        lenient().when(employeeAccess.requireUser()).thenReturn(new CustomUserDetails(User.builder().userId(3).username("tp")
                .fullName("TP").active(true).roles(Set.of(role("HR_MANAGER"))).build()));
    }

    private static Role role(String code) {
        return Role.builder().roleId(code.hashCode()).roleCode(code).roleName(code).active(true).build();
    }

    private TransferEmployeeRequest request(int unitId, String date) {
        return TransferEmployeeRequest.builder().employeeId(10).targetUnitId(unitId).decisionNumber("15/QĐ-TCCB").effectiveDate(date).build();
    }

    private WorkHistory work(String unit, LocalDate from, LocalDate to) {
        WorkHistory work = WorkHistory.builder().employeeId(10).workingUnit(unit).fromDate(from).toDate(to).build();
        works.add(work);
        return work;
    }

    private void assertRefused(TransferEmployeeRequest request) {
        assertThrows(BadRequestException.class, () -> service.transferEmployee(request));
        assertEquals(1, profile.getUnitId());
        assertEquals(1, account.getUnitId());
        verify(workRepository, never()).save(any());
    }

    @Test
    @DisplayName("Không nhận chuyển vào chính đơn vị đang ở, ngày sai hoặc ngày chưa tới")
    void refusesInvalidDecision() {
        assertRefused(request(1, "2026-01-05"));
        assertRefused(request(2, "05/01/2026"));
        assertRefused(request(2, LocalDate.now().plusMonths(3).toString()));
    }

    @Test
    @DisplayName("Không điều chuyển hồ sơ đã xóa")
    void refusesDeletedProfile() {
        when(profileRepository.findActiveById(10)).thenReturn(Optional.empty());
        TransferEmployeeRequest request = request(2, "2026-01-05");
        assertThrows(ResourceNotFoundException.class, () -> service.transferEmployee(request));
    }

    @Test
    @DisplayName("Tài khoản đi theo hồ sơ và không còn quản lý đơn vị cũ")
    void movesAccountAndDropsManagerRole() {
        String message = service.transferEmployee(request(2, "2026-01-05"));
        assertEquals(2, profile.getUnitId());
        assertEquals(2, account.getUnitId());
        assertEquals(List.of("EMPLOYEE"), account.getRoles().stream().map(Role::getRoleCode).toList());
        assertTrue(message.contains("gỡ vai trò Trưởng đơn vị"));
    }

    @Test
    @DisplayName("Kết thúc công tác ở đơn vị cũ, mở mốc mới từ ngày hiệu lực")
    void closesOldWorkHistory() {
        WorkHistory finished = work("Trường THPT", LocalDate.of(2010, 9, 1), LocalDate.of(2014, 8, 31));
        WorkHistory current = work("khoa luật", LocalDate.of(2014, 9, 1), null);
        WorkHistory sideJob = work("Câu lạc bộ Cờ vua", LocalDate.of(2020, 1, 1), null);
        service.transferEmployee(request(2, "2026-01-05"));

        assertEquals(LocalDate.of(2026, 1, 4), current.getToDate());
        assertEquals(LocalDate.of(2014, 8, 31), finished.getToDate());
        assertNull(sideJob.getToDate());
        ArgumentCaptor<WorkHistory> captor = ArgumentCaptor.forClass(WorkHistory.class);
        verify(workRepository).save(captor.capture());
        assertEquals(LocalDate.of(2026, 1, 5), captor.getValue().getFromDate());
        assertEquals("Khoa CNTT", captor.getValue().getWorkingUnit());
        assertNull(captor.getValue().getToDate());
    }

    @Test
    @DisplayName("Ngày hiệu lực không được trước ngày bắt đầu ở đơn vị cũ")
    void refusesDateBeforeCurrentWork() {
        work("Khoa Luật", LocalDate.of(2026, 3, 1), null);
        assertRefused(request(2, "2026-01-05"));
    }
}
