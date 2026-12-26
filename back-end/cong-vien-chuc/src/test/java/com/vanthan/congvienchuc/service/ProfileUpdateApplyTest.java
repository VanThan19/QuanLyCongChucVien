package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vanthan.congvienchuc.dto.request.CreateProfileUpdateRequest;
import com.vanthan.congvienchuc.dto.request.ReviewProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.FamilyRelation;
import com.vanthan.congvienchuc.entity.FamilyRelationSide;
import com.vanthan.congvienchuc.entity.ForeignLanguage;
import com.vanthan.congvienchuc.entity.PositionHistory;
import com.vanthan.congvienchuc.entity.ProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.RequestStatus;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.TrainingHistory;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.entity.WorkHistory;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.FamilyRelationRepository;
import com.vanthan.congvienchuc.repository.ForeignLanguageRepository;
import com.vanthan.congvienchuc.repository.PositionHistoryRepository;
import com.vanthan.congvienchuc.repository.ProfileUpdateRequestRepository;
import com.vanthan.congvienchuc.repository.TrainingHistoryRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.repository.WorkHistoryRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import jakarta.validation.Validation;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.event.EventListener;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Yêu cầu được duyệt phải thật sự ghi vào hồ sơ, hoặc bị chặn với lý do rõ ràng. */
@ExtendWith(MockitoExtension.class)
class ProfileUpdateApplyTest {

    private static final int EMPLOYEE_ID = 10;
    private static final int UNIT_ID = 5;

    @Mock private ProfileUpdateRequestRepository requestRepository;
    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private TrainingHistoryRepository trainingRepository;
    @Mock private ForeignLanguageRepository languageRepository;
    @Mock private WorkHistoryRepository workRepository;
    @Mock private FamilyRelationRepository familyRepository;
    @Mock private PositionHistoryRepository positionRepository;
    @Mock private UserRepository userRepository;
    @Mock private UserEmployeeLinkRepository linkRepository;
    @Mock private EmployeeAccess employeeAccess;
    @Mock private AuditLogService auditLogService;
    @Mock private PasswordEncoder passwordEncoder;

    private final ObjectMapper mapper = new ObjectMapper();
    private ProfileUpdateRequestServiceImpl service;
    private EmployeeProfile profile;
    private CustomUserDetails hrManager;
    private CustomUserDetails unitManager;

    @BeforeEach
    void setUp() {
        ProfileRecordWriter writer = new ProfileRecordWriter(
                trainingRepository, languageRepository, workRepository, familyRepository, positionRepository,
                Validation.buildDefaultValidatorFactory().getValidator());
        service = new ProfileUpdateRequestServiceImpl(
                requestRepository, profileRepository, trainingRepository, languageRepository, userRepository,
                linkRepository, writer, employeeAccess, auditLogService, passwordEncoder, org.mockito.Mockito.mock(com.vanthan.congvienchuc.repository.UnitRepository.class));

        profile = EmployeeProfile.builder()
                .employeeId(EMPLOYEE_ID).employeeCode("CB010").unitId(UNIT_ID)
                .birthName("Nguyễn Văn A").currentPosition("Chuyên viên").build();
        hrManager = user(200, "hr", "HR_MANAGER", null);
        unitManager = user(300, "truongdonvi", "UNIT_MANAGER", UNIT_ID);

        lenient().when(profileRepository.findActiveByIdForUpdate(EMPLOYEE_ID)).thenReturn(Optional.of(profile));
        lenient().when(profileRepository.findById(EMPLOYEE_ID)).thenReturn(Optional.of(profile));
        lenient().when(profileRepository.existsById(EMPLOYEE_ID)).thenReturn(true);
        lenient().when(requestRepository.save(any())).thenAnswer(call -> call.getArgument(0));
        lenient().when(employeeAccess.requireUser()).thenReturn(hrManager);
        lenient().when(employeeAccess.canRequestUpdate(EMPLOYEE_ID)).thenReturn(true);
    }

    private CustomUserDetails user(int id, String username, String role, Integer unitId) {
        return new CustomUserDetails(User.builder()
                .userId(id).username(username).fullName(username).unitId(unitId).active(true)
                .roles(Set.of(Role.builder().roleId(id).roleCode(role).roleName(role).active(true).build()))
                .build());
    }

    private ProfileUpdateRequest pending(String json) {
        ProfileUpdateRequest entity = ProfileUpdateRequest.builder()
                .requestId(1L).employeeId(EMPLOYEE_ID).requestedBy(100)
                .requestTitle("Bổ sung").requestedChanges(json).requestStatus(RequestStatus.PENDING).build();
        lenient().when(requestRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(entity));
        return entity;
    }

    private void approve() {
        service.review(1L, ReviewProfileUpdateRequest.builder().status(RequestStatus.APPROVED).build());
    }

    private String change(String field, String value) {
        return "{\"field\":\"" + field + "\",\"currentValue\":\"cũ\",\"requestedValue\":\"" + value + "\"}";
    }

    private String record(String field, String data) {
        return "{\"field\":\"" + field + "\",\"requestedValue\":\"tóm tắt\",\"data\":" + data + "}";
    }

    private ProfileUpdateRequest create(String json) {
        service.create(EMPLOYEE_ID, CreateProfileUpdateRequest.builder()
                .requestTitle("Bổ sung").requestedChanges(json).build());
        ArgumentCaptor<ProfileUpdateRequest> captor = ArgumentCaptor.forClass(ProfileUpdateRequest.class);
        verify(requestRepository).save(captor.capture());
        return captor.getValue();
    }

    @Test
    @DisplayName("Khởi động ứng dụng không áp lại các yêu cầu đã duyệt")
    void noStartupListener() {
        assertTrue(Arrays.stream(ProfileUpdateRequestServiceImpl.class.getDeclaredMethods())
                .noneMatch(method -> method.isAnnotationPresent(EventListener.class)));
    }

    @Test
    @DisplayName("Duyệt trường đơn thì hồ sơ đổi theo và nhật ký ghi giá trị cũ thật")
    void approve_singleField() {
        profile.setHometown("Nam Định");
        ProfileUpdateRequest entity = pending(change("Quê quán", "Hà Nội"));

        approve();

        assertEquals("Hà Nội", profile.getHometown());
        assertEquals(RequestStatus.APPROVED, entity.getRequestStatus());
        verify(auditLogService).logChange(eq(200), any(), any(), any(),
                eq("Quê quán: Nam Định"), eq("Quê quán: Hà Nội"), any());
    }

    @Test
    @DisplayName("Duyệt trường ngày")
    void approve_dateField() {
        pending(change("Ngày sinh", "1990-05-20"));
        approve();
        assertEquals(LocalDate.of(1990, 5, 20), profile.getDateOfBirth());
    }

    @Test
    @DisplayName("Lịch sử chức vụ thêm một dòng, không ghi đè chức vụ hiện tại")
    void approve_positionHistory() {
        pending(record("Lịch sử chức vụ",
                "{\"positionTitle\":\"Phó phòng\",\"unitName\":\"Phòng A\",\"fromDate\":\"2020-01-01\",\"decisionNumber\":\"12/QĐ\"}"));

        approve();

        ArgumentCaptor<PositionHistory> captor = ArgumentCaptor.forClass(PositionHistory.class);
        verify(positionRepository).save(captor.capture());
        assertEquals("Phó phòng", captor.getValue().getPositionTitle());
        assertEquals(EMPLOYEE_ID, captor.getValue().getEmployeeId());
        assertEquals("Chuyên viên", profile.getCurrentPosition());
    }

    @Test
    @DisplayName("Quá trình đào tạo thêm đúng dữ liệu đã nhập")
    void approve_training() {
        pending(record("Quá trình đào tạo",
                "{\"certificate\":\"Thạc sĩ Luật\",\"schoolName\":\"ĐH Luật Hà Nội\",\"toDate\":\"2022-06-30\"}"));
        approve();
        ArgumentCaptor<TrainingHistory> captor = ArgumentCaptor.forClass(TrainingHistory.class);
        verify(trainingRepository).save(captor.capture());
        assertEquals("ĐH Luật Hà Nội", captor.getValue().getSchoolName());
        assertEquals(LocalDate.of(2022, 6, 30), captor.getValue().getToDate());
        assertNull(captor.getValue().getFromDate());
    }

    @Test
    @DisplayName("Ngoại ngữ thêm dòng và điền trình độ ngoại ngữ nếu đang trống")
    void approve_language() {
        pending(record("Ngoại ngữ",
                "{\"language\":\"Tiếng Pháp\",\"level\":\"B2\",\"issuer\":\"IFV\",\"year\":\"2021\"}"));
        approve();
        ArgumentCaptor<ForeignLanguage> captor = ArgumentCaptor.forClass(ForeignLanguage.class);
        verify(languageRepository).save(captor.capture());
        assertEquals(2021, captor.getValue().getYear());
        assertEquals("Tiếng Pháp (B2)", profile.getForeignLanguage());
    }

    @Test
    @DisplayName("Quá trình công tác và quan hệ gia đình thêm dòng tương ứng")
    void approve_workAndFamily() {
        pending(record("Quá trình công tác", "{\"workingUnit\":\"Sở Nội vụ\",\"fromDate\":\"2015-03-01\"}"));
        approve();
        ArgumentCaptor<WorkHistory> work = ArgumentCaptor.forClass(WorkHistory.class);
        verify(workRepository).save(work.capture());
        assertEquals("Sở Nội vụ", work.getValue().getWorkingUnit());

        pending(record("Quan hệ gia đình",
                "{\"side\":\"SPOUSE\",\"relationship\":\"Cha\",\"fullName\":\"Trần Văn C\",\"yearOfBirth\":\"1955\"}"));
        approve();
        ArgumentCaptor<FamilyRelation> family = ArgumentCaptor.forClass(FamilyRelation.class);
        verify(familyRepository).save(family.capture());
        assertEquals(FamilyRelationSide.SPOUSE, family.getValue().getSide());
        assertEquals(1955, family.getValue().getYearOfBirth());
    }

    @ParameterizedTest
    @ValueSource(strings = {"Thông tin cá nhân", "Thông tin khác", "Lịch sử chức vụ", "Quá trình công tác", "Quan hệ gia đình"})
    @DisplayName("Yêu cầu cũ chỉ có chữ, không ghi được vào hồ sơ thì không được đánh dấu đã duyệt")
    void approve_notApplicable(String field) {
        ProfileUpdateRequest entity = pending(change(field, "nội dung tự do"));

        assertThrows(BadRequestException.class, this::approve);

        assertEquals(RequestStatus.PENDING, entity.getRequestStatus());
        assertEquals("Chuyên viên", profile.getCurrentPosition());
        verify(requestRepository, never()).save(any());
        verifyNoInteractions(auditLogService);
    }

    @Test
    @DisplayName("Yêu cầu đào tạo dạng chữ gửi từ trước vẫn duyệt được")
    void approve_legacyTraining() {
        pending(change("Quá trình đào tạo", "Bằng Thạc sĩ do Trường X cấp ngày 2024-10-15. Chuyên ngành: Luật."));
        approve();
        verify(trainingRepository).save(any());
    }

    @Test
    @DisplayName("Khóa ẩn trong JSON không được áp vào hồ sơ")
    void approve_ignoresHiddenKeys() {
        pending("{\"field\":\"Quê quán\",\"requestedValue\":\"Hà Nội\",\"currentPosition\":\"Giám đốc\"}");
        approve();
        assertEquals("Hà Nội", profile.getHometown());
        assertEquals("Chuyên viên", profile.getCurrentPosition());
    }

    @Test
    @DisplayName("Email được đổi trên tài khoản liên kết với hồ sơ, không phải tài khoản người gửi")
    void approve_emailGoesToLinkedAccount() {
        User owner = User.builder().userId(77).username("canbo").build();
        UserEmployeeLink link = new UserEmployeeLink();
        link.setUserId(77);
        link.setEmployeeId(EMPLOYEE_ID);
        lenient().when(linkRepository.findByEmployeeId(EMPLOYEE_ID)).thenReturn(Optional.of(link));
        lenient().when(userRepository.findById(77)).thenReturn(Optional.of(owner));
        pending(change("Email", "moi@example.com"));

        approve();

        assertEquals("moi@example.com", owner.getEmail());
    }

    @Test
    @DisplayName("Không có tài khoản liên kết thì không đổi email của người gửi")
    void approve_emailWithoutAccount() {
        User sender = User.builder().userId(100).username("nguoikhac").email("cu@example.com").build();
        lenient().when(userRepository.findById(100)).thenReturn(Optional.of(sender));
        pending(change("Email", "moi@example.com"));

        assertThrows(BadRequestException.class, this::approve);
        assertEquals("cu@example.com", sender.getEmail());
    }

    @ParameterizedTest
    @ValueSource(strings = {"Chức vụ hiện tại", "currentPosition", "Lịch sử chức vụ", "Số CCCD", "Ngày sinh", "Kỷ luật"})
    @DisplayName("Trưởng đơn vị không duyệt được mục thuộc thẩm quyền Phòng TCCB")
    void unitManager_cannotApproveHrFields(String field) {
        lenient().when(employeeAccess.requireUser()).thenReturn(unitManager);
        pending(change(field, "2000-01-01"));
        assertThrows(ForbiddenException.class, this::approve);
    }

    @Test
    @DisplayName("Trưởng đơn vị vẫn duyệt được mục thông thường")
    void unitManager_approvesOrdinaryField() {
        lenient().when(employeeAccess.requireUser()).thenReturn(unitManager);
        pending(change("Nơi ở hiện nay", "12 Lê Lợi"));
        approve();
        assertEquals("12 Lê Lợi", profile.getCurrentAddress());
    }

    @Test
    @DisplayName("Không ai được tự duyệt hay tự từ chối yêu cầu về hồ sơ của chính mình")
    void review_ownRequestIsRefused() {
        for (CustomUserDetails reviewer : java.util.List.of(unitManager, hrManager)) {
            lenient().when(employeeAccess.requireUser()).thenReturn(reviewer);
            lenient().when(employeeAccess.employeeIdOf(reviewer)).thenReturn(EMPLOYEE_ID);
            ProfileUpdateRequest entity = pending(change("Nơi ở hiện nay", "12 Lê Lợi"));
            assertThrows(ForbiddenException.class, this::approve);
            assertEquals(RequestStatus.PENDING, entity.getRequestStatus());
        }
    }

    @Test
    @DisplayName("Tóm tắt cho người duyệt do máy chủ dựng từ dữ liệu, không lấy chữ client gửi lên")
    void create_buildsSummaryFromData() throws Exception {
        ProfileUpdateRequest saved = create("{\"field\":\"Quá trình công tác\",\"requestedValue\":\"nội dung khác\","
                + "\"hidden\":\"x\",\"data\":{\"workingUnit\":\"Sở Y tế\",\"fromDate\":\"2018-02-01\"}}");

        JsonNode json = mapper.readTree(saved.getRequestedChanges());
        assertEquals("Đơn vị công tác: Sở Y tế; Từ: 01/02/2018", json.get("requestedValue").asText());
        assertEquals("Sở Y tế", json.get("data").get("workingUnit").asText());
        assertFalse(json.has("hidden"));
        verify(workRepository, never()).save(any());
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{\"field\":\"Thông tin khác\",\"requestedValue\":\"abc\"}",
            "{\"field\":\"Quá trình công tác\",\"requestedValue\":\"abc\"}",
            "{\"field\":\"Quá trình công tác\",\"data\":{\"workingUnit\":\"A\",\"fromDate\":\"2020-01-01\",\"toDate\":\"2019-01-01\"}}",
            "{\"field\":\"Ngoại ngữ\",\"data\":{\"language\":\"Tiếng Anh\"}}",
            "{\"field\":\"Ngày sinh\",\"requestedValue\":\"20/05/1990\"}",
            "{\"field\":\"Giới tính\",\"requestedValue\":\"abc\"}",
            "{\"field\":\"Quê quán\",\"requestedValue\":\"  \"}",
            "{\"field\":\"Số điện thoại\",\"requestedValue\":\"abc\"}",
            "không phải json"
    })
    @DisplayName("Yêu cầu không ghi được vào hồ sơ bị từ chối ngay lúc gửi")
    void create_rejectsInvalid(String json) {
        CreateProfileUpdateRequest request = CreateProfileUpdateRequest.builder()
                .requestTitle("Bổ sung").requestedChanges(json).build();
        assertThrows(BadRequestException.class, () -> service.create(EMPLOYEE_ID, request));
        verify(requestRepository, never()).save(any());
    }
}
