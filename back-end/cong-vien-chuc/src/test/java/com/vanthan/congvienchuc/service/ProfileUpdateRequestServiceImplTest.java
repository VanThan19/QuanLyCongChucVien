package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vanthan.congvienchuc.dto.CreateProfileUpdateRequest;
import com.vanthan.congvienchuc.dto.ProfileUpdateRequestDTO;
import com.vanthan.congvienchuc.dto.ReviewProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.RequestStatus;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.ProfileUpdateRequestRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProfileUpdateRequestServiceImplTest {

    @Mock
    private ProfileUpdateRequestRepository profileUpdateRequestRepository;

    @Mock
    private EmployeeProfileRepository employeeProfileRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserEmployeeLinkRepository userEmployeeLinkRepository;

    @Mock
    private AuditLogService auditLogService;

    @Mock
    private EmployeeAccess employeeAccess;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private ProfileUpdateRequestServiceImpl profileUpdateRequestService;

    private User requesterUser;
    private User reviewerUser;
    private CustomUserDetails requesterDetails;
    private CustomUserDetails reviewerDetails;
    private ProfileUpdateRequest testRequest;
    private CreateProfileUpdateRequest createDto;

    @BeforeEach
    void setUp() {
        Role employeeRole = Role.builder().roleId(1).roleCode("EMPLOYEE").roleName("Cán bộ").active(true).build();
        Role hrRole = Role.builder().roleId(2).roleCode("HR_MANAGER").roleName("Trưởng phòng nhân sự").active(true).build();

        requesterUser = User.builder()
                .userId(100)
                .username("nguyenvana")
                .fullName("Nguyễn Văn A")
                .roles(Set.of(employeeRole))
                .active(true)
                .build();

        reviewerUser = User.builder()
                .userId(200)
                .username("tranvanb")
                .fullName("Trần Văn B")
                .roles(Set.of(hrRole))
                .active(true)
                .build();

        requesterDetails = new CustomUserDetails(requesterUser);
        reviewerDetails = new CustomUserDetails(reviewerUser);

        testRequest = ProfileUpdateRequest.builder()
                .requestId(1L)
                .employeeId(10)
                .requestedBy(100)
                .requestTitle("Cập nhật số điện thoại")
                .requestDescription("Đổi sang số điện thoại mới")
                .requestedChanges("{\"field\":\"phone\",\"currentValue\":\"0912345678\",\"requestedValue\":\"0987654321\"}")
                .requestStatus(RequestStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .build();

        createDto = CreateProfileUpdateRequest.builder()
                .requestTitle("Cập nhật số điện thoại")
                .requestDescription("Đổi sang số điện thoại mới")
                .field("phone")
                .currentValue("0912345678")
                .requestedValue("0987654321")
                .build();
    }

    @Test
    @DisplayName("Lấy danh sách yêu cầu của cán bộ thành công khi có quyền")
    void getByEmployeeId_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(true);
        when(profileUpdateRequestRepository.findByEmployeeIdOrderByRequestIdDesc(10))
                .thenReturn(List.of(testRequest));
        when(userRepository.findAllById(any())).thenReturn(List.of(requesterUser));

        List<ProfileUpdateRequestDTO> result = profileUpdateRequestService.getByEmployeeId(10);

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Cập nhật số điện thoại", result.get(0).getRequestTitle());
        assertEquals("Nguyễn Văn A", result.get(0).getRequesterName());
    }

    @Test
    @DisplayName("Cán bộ tạo yêu cầu bổ sung lý lịch thành công khi có quyền")
    void create_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canRequestUpdate(10)).thenReturn(true);
        when(employeeAccess.requireUser()).thenReturn(requesterDetails);
        when(profileUpdateRequestRepository.save(any(ProfileUpdateRequest.class))).thenReturn(testRequest);

        ProfileUpdateRequestDTO result = profileUpdateRequestService.create(10, createDto);

        assertNotNull(result);
        assertEquals(1L, result.getRequestId());
        assertEquals(RequestStatus.PENDING, result.getRequestStatus());
        verify(profileUpdateRequestRepository).save(any(ProfileUpdateRequest.class));
    }

    @Test
    @DisplayName("Nhân sự phê duyệt yêu cầu thành công và số điện thoại được đổi trên tài khoản của cán bộ")
    void review_Approve_Success() {
        when(employeeProfileRepository.findActiveByIdForUpdate(10)).thenReturn(Optional.of(
                EmployeeProfile.builder().employeeId(10).employeeCode("nguyenvana").birthName("Nguyễn Văn A").build()));
        when(employeeAccess.requireUser()).thenReturn(reviewerDetails);
        when(profileUpdateRequestRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testRequest));
        when(profileUpdateRequestRepository.save(any(ProfileUpdateRequest.class))).thenReturn(testRequest);
        when(userRepository.findById(100)).thenReturn(Optional.of(requesterUser));

        ReviewProfileUpdateRequest reviewDto = ReviewProfileUpdateRequest.builder()
                .status(RequestStatus.APPROVED)
                .reviewComment("Đã duyệt cập nhật")
                .build();

        ProfileUpdateRequestDTO result = profileUpdateRequestService.review(1L, reviewDto);

        assertNotNull(result);
        assertEquals(RequestStatus.APPROVED, testRequest.getRequestStatus());
        assertEquals(200, testRequest.getReviewedBy());
        assertEquals("Đã duyệt cập nhật", testRequest.getReviewComment());
        assertEquals("0987654321", requesterUser.getPhone());
    }

    @Test
    @DisplayName("Nhân sự từ chối yêu cầu thành công")
    void review_Reject_Success() {
        when(employeeAccess.requireUser()).thenReturn(reviewerDetails);
        when(profileUpdateRequestRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testRequest));
        when(profileUpdateRequestRepository.save(any(ProfileUpdateRequest.class))).thenReturn(testRequest);
        when(userRepository.findById(100)).thenReturn(Optional.of(requesterUser));

        ReviewProfileUpdateRequest reviewDto = ReviewProfileUpdateRequest.builder()
                .status(RequestStatus.REJECTED)
                .reviewComment("Không đủ căn cứ điều chỉnh")
                .build();

        ProfileUpdateRequestDTO result = profileUpdateRequestService.review(1L, reviewDto);

        assertNotNull(result);
        assertEquals(RequestStatus.REJECTED, testRequest.getRequestStatus());
    }

    @Test
    @DisplayName("Cán bộ hủy yêu cầu đang chờ duyệt thành công")
    void cancel_Success() {
        when(profileUpdateRequestRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testRequest));
        when(employeeAccess.requireUser()).thenReturn(requesterDetails);
        when(profileUpdateRequestRepository.save(any(ProfileUpdateRequest.class))).thenReturn(testRequest);

        ProfileUpdateRequestDTO result = profileUpdateRequestService.cancel(1L);

        assertNotNull(result);
        assertEquals(RequestStatus.CANCELLED, testRequest.getRequestStatus());
    }

    @Test
    @DisplayName("Hủy yêu cầu ném ngoại lệ khi yêu cầu đã được duyệt")
    void cancel_AlreadyProcessed() {
        testRequest.setRequestStatus(RequestStatus.APPROVED);
        when(profileUpdateRequestRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testRequest));
        when(employeeAccess.requireUser()).thenReturn(requesterDetails);

        assertThrows(IllegalStateException.class, () -> profileUpdateRequestService.cancel(1L));
    }

    @Test
    @DisplayName("Trưởng phòng TCCB kiêm trưởng đơn vị vẫn thấy và duyệt được yêu cầu của đơn vị khác")
    void dualRole_keepsWholeAgencyScope() {
        CustomUserDetails dual = new CustomUserDetails(User.builder().userId(200).username("tranvanb").fullName("Trần Văn B")
                .unitId(1).active(true).roles(Set.of(
                        Role.builder().roleId(2).roleCode("HR_MANAGER").roleName("a").active(true).build(),
                        Role.builder().roleId(3).roleCode("UNIT_MANAGER").roleName("b").active(true).build())).build());
        when(employeeAccess.requireUser()).thenReturn(dual);
        when(profileUpdateRequestRepository.findAllByOrderByRequestIdDesc()).thenReturn(List.of(testRequest));
        when(profileUpdateRequestRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testRequest));
        when(profileUpdateRequestRepository.save(any())).thenAnswer(call -> call.getArgument(0));

        assertEquals(1, profileUpdateRequestService.getAll(null, null).size());
        // Màn hình trưởng đơn vị của người này vẫn lọc theo đơn vị mình
        assertEquals(0, profileUpdateRequestService.getAll(null, 1).size());

        ReviewProfileUpdateRequest review = new ReviewProfileUpdateRequest();
        review.setStatus(RequestStatus.REJECTED);
        assertEquals(RequestStatus.REJECTED, profileUpdateRequestService.review(1L, review).getRequestStatus());
    }
}
