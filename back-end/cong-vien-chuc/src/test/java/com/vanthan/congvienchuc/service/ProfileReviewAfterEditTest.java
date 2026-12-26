package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;

import com.vanthan.congvienchuc.dto.FamilyRelationRequest;
import com.vanthan.congvienchuc.dto.PositionHistoryRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.FamilyRelation;
import com.vanthan.congvienchuc.entity.PositionHistory;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.FamilyRelationRepository;
import com.vanthan.congvienchuc.repository.PositionHistoryRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** Sửa bảng con khi được mở cổng thì hồ sơ đã duyệt phải chờ duyệt lại. */
@ExtendWith(MockitoExtension.class)
class ProfileReviewAfterEditTest {

    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UserEmployeeLinkRepository linkRepository;
    @Mock private FamilyRelationRepository familyRepository;
    @Mock private PositionHistoryRepository positionRepository;
    @Mock private AuditLogService auditLogService;
    private FamilyRelationServiceImpl familyService;
    private PositionHistoryServiceImpl positionService;
    private EmployeeProfile profile;

    @BeforeEach
    void setUp() {
        EmployeeAccess access = new EmployeeAccess(linkRepository, profileRepository);
        ProfileEditTracker tracker = new ProfileEditTracker(profileRepository, access, auditLogService);
        familyService = new FamilyRelationServiceImpl(familyRepository, profileRepository, access, tracker);
        positionService = new PositionHistoryServiceImpl(positionRepository, profileRepository, access, tracker);
        profile = EmployeeProfile.builder().employeeId(10).employeeCode("CB010").unitId(5).birthName("A")
                .profileStatus(ProfileStatus.APPROVED).editWindowUntil(LocalDateTime.now().plusDays(3)).build();
        lenient().when(profileRepository.existsById(10)).thenReturn(true);
        lenient().when(profileRepository.findById(10)).thenReturn(Optional.of(profile));
        lenient().when(profileRepository.findByEmployeeCodeIgnoreCaseAndDeletedFalse("CB010")).thenReturn(Optional.of(profile));
        lenient().when(familyRepository.save(any())).thenAnswer(call -> call.getArgument(0));
        lenient().when(familyRepository.findById(1)).thenReturn(Optional.of(
                FamilyRelation.builder().relationId(1).employeeId(10).fullName("B").build()));
        lenient().when(positionRepository.save(any())).thenAnswer(call -> call.getArgument(0));
        loginAs("EMPLOYEE");
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void loginAs(String role) {
        String username = role.equals("EMPLOYEE") ? "CB010" : "nhansu";
        CustomUserDetails user = new CustomUserDetails(User.builder().userId(1).username(username).fullName("A").unitId(5)
                .active(true).roles(Set.of(Role.builder().roleId(1).roleCode(role).roleName(role).active(true).build())).build());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    @Test
    @DisplayName("Cán bộ thêm người thân trong lúc mở cổng: hồ sơ về chờ duyệt, vẫn sửa tiếp được")
    void ownCreate() {
        familyService.create(10, new FamilyRelationRequest());
        assertEquals(ProfileStatus.PENDING, profile.getProfileStatus());
        positionService.create(10, new PositionHistoryRequest());
        assertEquals(ProfileStatus.PENDING, profile.getProfileStatus());
    }

    @Test
    @DisplayName("Cán bộ sửa hoặc xóa cũng phải chờ duyệt lại")
    void ownUpdateAndDelete() {
        familyService.update(1, new FamilyRelationRequest());
        assertEquals(ProfileStatus.PENDING, profile.getProfileStatus());
        profile.setProfileStatus(ProfileStatus.ACTIVE);
        familyService.delete(1);
        assertEquals(ProfileStatus.PENDING, profile.getProfileStatus());
    }

    @Test
    @DisplayName("Hồ sơ dự thảo vẫn là dự thảo")
    void ownDraft() {
        profile.setProfileStatus(ProfileStatus.DRAFT);
        familyService.create(10, new FamilyRelationRequest());
        assertEquals(ProfileStatus.DRAFT, profile.getProfileStatus());
    }

    @Test
    @DisplayName("Hết hạn cổng thì không sửa được")
    void windowClosed() {
        profile.setEditWindowUntil(LocalDateTime.now().minusMinutes(1));
        FamilyRelationRequest request = new FamilyRelationRequest();
        assertThrows(ForbiddenException.class, () -> familyService.create(10, request));
        assertEquals(ProfileStatus.APPROVED, profile.getProfileStatus());
    }

    @Test
    @DisplayName("Phòng TCCB sửa thì hồ sơ giữ trạng thái đã duyệt")
    void staffEdit() {
        loginAs("HR_OFFICER");
        familyService.create(10, new FamilyRelationRequest());
        assertEquals(ProfileStatus.APPROVED, profile.getProfileStatus());
    }

    @Test
    @DisplayName("Thêm, sửa, xóa một mục đều có nhật ký, lưu mà không đổi gì thì không ghi")
    void sectionChanges_areLogged() {
        loginAs("HR_OFFICER");
        FamilyRelationRequest wife = new FamilyRelationRequest();
        wife.setRelationship("Vợ");
        wife.setFullName("Trần Thị C");
        familyService.create(10, wife);
        verify(auditLogService).logByCurrentUser("UPDATE", "EmployeeProfile", "10", null,
                "CB010 A: Quan hệ gia đình: Vợ, Trần Thị C");
        familyService.update(1, wife);
        verify(auditLogService).logByCurrentUser("UPDATE", "EmployeeProfile", "10",
                "CB010 A: Quan hệ gia đình: B", "CB010 A: Quan hệ gia đình: Vợ, Trần Thị C");
        familyService.update(1, wife);
        familyService.delete(1);
        verify(auditLogService).logByCurrentUser("UPDATE", "EmployeeProfile", "10",
                "CB010 A: Quan hệ gia đình: Vợ, Trần Thị C", null);
        verifyNoMoreInteractions(auditLogService);
    }
}
