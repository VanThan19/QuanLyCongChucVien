package com.vanthan.congvienchuc.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.vanthan.congvienchuc.dto.request.CreateProfileUpdateRequest;
import com.vanthan.congvienchuc.dto.response.ProfileUpdateRequestDTO;
import com.vanthan.congvienchuc.dto.request.ReviewProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ForeignLanguage;
import com.vanthan.congvienchuc.entity.ProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.RequestStatus;
import com.vanthan.congvienchuc.entity.TrainingHistory;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.ForeignLanguageRepository;
import com.vanthan.congvienchuc.repository.ProfileUpdateRequestRepository;
import com.vanthan.congvienchuc.repository.TrainingHistoryRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import com.vanthan.congvienchuc.service.ProfileRecordWriter.RecordGroup;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.vanthan.congvienchuc.repository.UnitRepository;

@Service
@Transactional(readOnly = true)
public class ProfileUpdateRequestServiceImpl implements ProfileUpdateRequestService {

    private static final Set<String> STAFF_ROLES = Set.of("HR_MANAGER", "HR_OFFICER");
    private static final Set<String> PHONE_FIELDS = Set.of("số điện thoại", "điện thoại", "phone");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("[^@\\s]+@[^@\\s]+\\.[^@\\s]+");
    private static final Pattern PHONE_PATTERN = Pattern.compile("[0-9+() .-]{8,20}");

    private final ProfileUpdateRequestRepository profileUpdateRequestRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final TrainingHistoryRepository trainingHistoryRepository;
    private final ForeignLanguageRepository foreignLanguageRepository;
    private final UserRepository userRepository;
    private final UnitRepository unitRepository;
    private final UserEmployeeLinkRepository userEmployeeLinkRepository;
    private final ProfileRecordWriter profileRecordWriter;
    private final EmployeeAccess employeeAccess;
    private final ObjectMapper objectMapper;
    private final AuditLogService auditLogService;
    private final PasswordEncoder passwordEncoder;

    public ProfileUpdateRequestServiceImpl(
            ProfileUpdateRequestRepository profileUpdateRequestRepository,
            EmployeeProfileRepository employeeProfileRepository,
            TrainingHistoryRepository trainingHistoryRepository,
            ForeignLanguageRepository foreignLanguageRepository,
            UserRepository userRepository,
            UserEmployeeLinkRepository userEmployeeLinkRepository,
            ProfileRecordWriter profileRecordWriter,
            EmployeeAccess employeeAccess,
            AuditLogService auditLogService,
            PasswordEncoder passwordEncoder,
            UnitRepository unitRepository) {
        this.unitRepository = unitRepository;
        this.profileUpdateRequestRepository = profileUpdateRequestRepository;
        this.employeeProfileRepository = employeeProfileRepository;
        this.trainingHistoryRepository = trainingHistoryRepository;
        this.foreignLanguageRepository = foreignLanguageRepository;
        this.userRepository = userRepository;
        this.userEmployeeLinkRepository = userEmployeeLinkRepository;
        this.profileRecordWriter = profileRecordWriter;
        this.employeeAccess = employeeAccess;
        this.auditLogService = auditLogService;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public List<ProfileUpdateRequestDTO> getByEmployeeId(Integer employeeId) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem yêu cầu bổ sung lý lịch của cán bộ này");
        }

        List<ProfileUpdateRequest> requests = profileUpdateRequestRepository
                .findByEmployeeIdOrderByRequestIdDesc(employeeId);
        return mapToDtos(requests);
    }

    @Override
    public List<ProfileUpdateRequestDTO> getAll(RequestStatus status, Integer unitId) {
        CustomUserDetails currentUser = employeeAccess.requireUser();

        if (isUnitManagerOnly(currentUser)) {
            unitId = currentUser.getUser().getUnitId();
            if (unitId == null) {
                return List.of();
            }
        } else if (!isStaff(currentUser)) {
            throw new ForbiddenException("Chỉ cán bộ nhân sự, quản trị viên và trưởng đơn vị mới có quyền xem danh sách yêu cầu");
        }

        if (unitId != null) {
            List<ProfileUpdateRequest> requests = (status != null)
                    ? profileUpdateRequestRepository.findByUnitIdAndRequestStatusOrderByRequestIdDesc(unitId, status)
                    : profileUpdateRequestRepository.findByUnitIdOrderByRequestIdDesc(unitId);
            return mapToDtos(requests);
        }

        List<ProfileUpdateRequest> requests = (status != null)
                ? profileUpdateRequestRepository.findByRequestStatusOrderByRequestIdDesc(status)
                : profileUpdateRequestRepository.findAllByOrderByRequestIdDesc();

        return mapToDtos(requests);
    }

    @Override
    public ProfileUpdateRequestDTO getById(Long requestId) {
        ProfileUpdateRequest entity = getEntity(requestId);
        if (!employeeAccess.canView(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn không có quyền xem chi tiết yêu cầu này");
        }
        return mapToDtos(List.of(entity)).get(0);
    }

    @Override
    @Transactional
    public ProfileUpdateRequestDTO create(Integer employeeId, CreateProfileUpdateRequest request) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canRequestUpdate(employeeId)) {
            throw new ForbiddenException("Bạn chỉ được gửi yêu cầu bổ sung lý lịch cho chính mình");
        }

        CustomUserDetails currentUser = employeeAccess.requireUser();
        if (request.getVerifyPassword() != null && !request.getVerifyPassword().isBlank()) {
            User dbUser = userRepository.findById(currentUser.getUser().getUserId()).orElse(currentUser.getUser());
            if (!passwordEncoder.matches(request.getVerifyPassword(), dbUser.getPasswordHash())) {
                throw new IllegalArgumentException("Mật khẩu hiện tại không chính xác, không thể xác minh danh tính");
            }
        }
        Integer requesterId = currentUser.getUser().getUserId();

        RequestedChange change = validateChange(employeeId, request);

        ProfileUpdateRequest entity = ProfileUpdateRequest.builder()
                .employeeId(employeeId)
                .requestedBy(requesterId)
                .requestTitle(trimToNull(request.getRequestTitle()))
                .requestDescription(trimToNull(request.getRequestDescription()))
                .requestedChanges(writeChange(change))
                .requestStatus(RequestStatus.PENDING)
                .build();

        ProfileUpdateRequest saved = profileUpdateRequestRepository.save(entity);
        return toDto(saved, currentUser.getUser(), null);
    }

    @Override
    @Transactional
    public ProfileUpdateRequestDTO review(Long requestId, ReviewProfileUpdateRequest request) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        ProfileUpdateRequest entity = getEntityForUpdate(requestId);

        if (Objects.equals(entity.getEmployeeId(), employeeAccess.employeeIdOf(currentUser))) {
            throw new ForbiddenException(
                    "Bạn không được tự xét duyệt yêu cầu về hồ sơ của chính mình. Yêu cầu này do Phòng Tổ chức cán bộ (TCCB) xét duyệt.");
        }

        if (isUnitManagerOnly(currentUser)) {
            Integer unitId = currentUser.getUser().getUnitId();
            EmployeeProfile emp = employeeProfileRepository.findById(entity.getEmployeeId()).orElse(null);
            if (emp == null || !Objects.equals(emp.getUnitId(), unitId)) {
                throw new ForbiddenException("Trưởng đơn vị chỉ được xét duyệt yêu cầu của cán bộ trực thuộc đơn vị mình");
            }
        } else if (!isStaff(currentUser)) {
            throw new ForbiddenException("Bạn không có quyền phê duyệt hoặc từ chối yêu cầu bổ sung lý lịch");
        }

        if (request.getStatus() != RequestStatus.APPROVED && request.getStatus() != RequestStatus.REJECTED) {
            throw new IllegalArgumentException("Trạng thái xử lý chỉ có thể là APPROVED hoặc REJECTED");
        }

        if (isUnitManagerOnly(currentUser) && request.getStatus() == RequestStatus.APPROVED) {
            if (isTccbExclusiveField(readChange(entity.getRequestedChanges()).field())) {
                throw new ForbiddenException(
                        "Đề xuất thay đổi về nhân thân, CCCD, BHXH, Đảng, Chức vụ, Khen thưởng/Kỷ luật hoặc Tuyển dụng thuộc thẩm quyền phê duyệt của Phòng Tổ chức cán bộ (TCCB).");
            }
        }

        if (entity.getRequestStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("Yêu cầu này đã được xử lý trước đó hoặc đã bị hủy");
        }

        if (request.getStatus() == RequestStatus.APPROVED) {
            applyApprovedChange(entity, currentUser.getUser().getUserId());
        }

        entity.setRequestStatus(request.getStatus());
        entity.setReviewedBy(currentUser.getUser().getUserId());
        entity.setReviewedAt(LocalDateTime.now());
        entity.setReviewComment(trimToNull(request.getReviewComment()));

        ProfileUpdateRequest saved = profileUpdateRequestRepository.save(entity);
        User requester = userRepository.findById(saved.getRequestedBy()).orElse(null);
        return toDto(saved, requester, currentUser.getUser());
    }

    @Override
    @Transactional
    public ProfileUpdateRequestDTO cancel(Long requestId) {
        ProfileUpdateRequest entity = getEntityForUpdate(requestId);
        CustomUserDetails currentUser = employeeAccess.requireUser();

        boolean isRequester = Objects.equals(entity.getRequestedBy(), currentUser.getUser().getUserId());
        boolean isOwner = employeeAccess.canUpdate(entity.getEmployeeId());

        if (!isRequester && !isOwner) {
            throw new ForbiddenException("Bạn không có quyền hủy yêu cầu này");
        }

        if (entity.getRequestStatus() != RequestStatus.PENDING) {
            throw new IllegalStateException("Chỉ có thể hủy yêu cầu đang ở trạng thái chờ duyệt (PENDING)");
        }

        entity.setRequestStatus(RequestStatus.CANCELLED);
        ProfileUpdateRequest saved = profileUpdateRequestRepository.save(entity);

        User requester = userRepository.findById(saved.getRequestedBy()).orElse(null);
        User reviewer = saved.getReviewedBy() != null ? userRepository.findById(saved.getReviewedBy()).orElse(null) : null;
        return toDto(saved, requester, reviewer);
    }

    private ProfileUpdateRequest getEntity(Long requestId) {
        return profileUpdateRequestRepository.findById(requestId).orElseThrow(() -> requestNotFound(requestId));
    }

    private ProfileUpdateRequest getEntityForUpdate(Long requestId) {
        return profileUpdateRequestRepository.findByIdForUpdate(requestId).orElseThrow(() -> requestNotFound(requestId));
    }

    private ResourceNotFoundException requestNotFound(Long requestId) {
        return new ResourceNotFoundException("Không tìm thấy yêu cầu bổ sung lý lịch với ID: " + requestId);
    }

    private void ensureEmployeeExists(Integer employeeId) {
        if (employeeId == null || !employeeProfileRepository.existsById(employeeId)) {
            throw new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + employeeId);
        }
    }

    private boolean isStaff(CustomUserDetails currentUser) {
        return currentUser.getRoleCodes().stream().anyMatch(STAFF_ROLES::contains);
    }

    /** Trưởng đơn vị kiêm nhiệm Phòng TCCB thì dùng quyền của Phòng TCCB. */
    private boolean isUnitManagerOnly(CustomUserDetails currentUser) {
        return currentUser.getRoleCodes().contains("UNIT_MANAGER") && !isStaff(currentUser);
    }

    private boolean isTccbExclusiveField(String field) {
        return RecordGroup.find(field).filter(group -> group == RecordGroup.POSITION).isPresent()
                || ProfileUpdateField.find(field).filter(ProfileUpdateField::isHrOnly).isPresent();
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    /** Nội dung yêu cầu: trường hoặc nhóm cần đổi, giá trị cho người duyệt đọc và dữ liệu của dòng cần thêm. */
    private record RequestedChange(String field, String currentValue, String requestedValue, JsonNode data) {
    }

    /**
     * Kiểm tra ngay lúc gửi để yêu cầu nào cũng ghi được vào hồ sơ khi duyệt.
     * Với các bảng con, nội dung cho người duyệt đọc do máy chủ dựng từ chính dữ liệu sẽ được ghi.
     */
    private RequestedChange validateChange(Integer employeeId, CreateProfileUpdateRequest request) {
        RequestedChange change = isBlank(request.getRequestedChanges())
                ? new RequestedChange(
                        textOrEmpty(request.getField()),
                        textOrEmpty(request.getCurrentValue()),
                        textOrEmpty(request.getRequestedValue()),
                        null)
                : readChange(request.getRequestedChanges());

        Optional<RecordGroup> group = RecordGroup.find(change.field());
        if (group.isPresent()) {
            if (change.data() == null) {
                throw new BadRequestException(
                        "Vui lòng nhập đủ các ô của nhóm \"" + change.field() + "\" thay vì chỉ ghi nội dung dạng chữ");
            }
            String summary = profileRecordWriter.prepare(employeeId, group.get(), change.data()).summary();
            return new RequestedChange(change.field(), change.currentValue(), summary, change.data());
        }

        if (isContactField(change.field())) {
            validateContact(change.field(), change.requestedValue());
        } else {
            ProfileUpdateField.find(change.field())
                    .orElseThrow(() -> new BadRequestException(
                            "Vui lòng chọn đúng trường thông tin cần cập nhật"))
                    .validate(change.requestedValue());
        }
        return new RequestedChange(change.field(), change.currentValue(), change.requestedValue(), null);
    }

    private RequestedChange readChange(String json) {
        JsonNode root = null;
        if (!isBlank(json)) {
            try {
                root = objectMapper.readTree(json);
            } catch (JsonProcessingException ex) {
                root = null;
            }
        }
        if (root == null || !root.isObject()) {
            return new RequestedChange("", "", "", null);
        }
        JsonNode data = root.get("data");
        return new RequestedChange(
                root.path("field").asText("").trim(),
                root.path("currentValue").asText("").trim(),
                root.path("requestedValue").asText("").trim(),
                data != null && data.isObject() ? data : null);
    }

    private String writeChange(RequestedChange change) {
        ObjectNode root = objectMapper.createObjectNode();
        root.put("field", change.field());
        root.put("currentValue", trimToNull(change.currentValue()));
        root.put("requestedValue", change.requestedValue());
        if (change.data() != null) {
            root.set("data", change.data());
        }
        return root.toString();
    }

    private String textOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private List<ProfileUpdateRequestDTO> mapToDtos(List<ProfileUpdateRequest> requests) {
        Set<Integer> userIds = requests.stream()
                .flatMap(r -> Stream.of(r.getRequestedBy(), r.getReviewedBy()))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Integer, User> userMap = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getUserId, Function.identity()));

        return requests.stream()
                .map(r -> toDto(r, userMap.get(r.getRequestedBy()), userMap.get(r.getReviewedBy())))
                .toList();
    }

    private ProfileUpdateRequestDTO toDto(ProfileUpdateRequest entity, User requester, User reviewer) {
        var employee = employeeProfileRepository.findById(entity.getEmployeeId()).orElse(null);
        String unitName = employee == null || employee.getUnitId() == null ? null
                : unitRepository.findById(employee.getUnitId()).map(unit -> unit.getUnitName()).orElse(null);
        return ProfileUpdateRequestDTO.builder()
                .requestId(entity.getRequestId())
                .employeeId(entity.getEmployeeId())
                .employeeCode(employee == null ? null : employee.getEmployeeCode())
                .unitName(unitName)
                .requestedBy(entity.getRequestedBy())
                .requesterName(requester != null ? requester.getFullName() : null)
                .requestTitle(entity.getRequestTitle())
                .requestDescription(entity.getRequestDescription())
                .requestedChanges(entity.getRequestedChanges())
                .requestStatus(entity.getRequestStatus())
                .reviewedBy(entity.getReviewedBy())
                .reviewerName(reviewer != null ? reviewer.getFullName() : null)
                .reviewedAt(entity.getReviewedAt())
                .reviewComment(entity.getReviewComment())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .build();
    }

    /** Ghi nội dung được duyệt vào hồ sơ. Ném lỗi nếu không ghi được, để yêu cầu không bị đánh dấu đã duyệt oan. */
    private void applyApprovedChange(ProfileUpdateRequest entity, Integer reviewerUserId) {
        EmployeeProfile profile = employeeProfileRepository.findActiveByIdForUpdate(entity.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy hồ sơ cán bộ với mã " + entity.getEmployeeId()));

        RequestedChange change = readChange(entity.getRequestedChanges());
        String oldValue = applyChange(profile, entity.getRequestedBy(), change);
        employeeProfileRepository.save(profile);

        // Lưu vết thay đổi vào Audit Trail
        auditLogService.logChange(
                reviewerUserId,
                "APPROVE_PROFILE_UPDATE",
                "EmployeeProfile",
                String.valueOf(profile.getEmployeeId()),
                change.field() + ": " + oldValue,
                change.field() + ": " + change.requestedValue(),
                null
        );
    }

    /** Trả về giá trị cũ để lưu vết. */
    private String applyChange(EmployeeProfile profile, Integer requestedBy, RequestedChange change) {
        Optional<RecordGroup> group = RecordGroup.find(change.field());
        if (group.isPresent()) {
            applyRecord(profile, group.get(), change);
            return change.currentValue();
        }
        if (isContactField(change.field())) {
            return applyContact(profile, requestedBy, change);
        }
        return ProfileUpdateField.find(change.field())
                .orElseThrow(this::notApplicable)
                .apply(profile, change.requestedValue());
    }

    private void applyRecord(EmployeeProfile profile, RecordGroup group, RequestedChange change) {
        if (change.data() != null) {
            profileRecordWriter.prepare(profile.getEmployeeId(), group, change.data()).save().run();
            if (group == RecordGroup.LANGUAGE && isBlank(profile.getForeignLanguage())) {
                profile.setForeignLanguage(truncate(
                        change.data().path("language").asText("") + " (" + change.data().path("level").asText("") + ")",
                        255));
            }
            return;
        }

        // Yêu cầu gửi từ trước khi form có ô nhập riêng: chỉ đào tạo và ngoại ngữ tách được từ nội dung dạng chữ
        if (isBlank(change.requestedValue())) {
            throw notApplicable();
        }
        switch (group) {
            case TRAINING -> syncTrainingAndLanguageRecords(profile, change.requestedValue());
            case LANGUAGE -> syncForeignLanguageRecord(profile, change.requestedValue());
            default -> throw notApplicable();
        }
    }

    private BadRequestException notApplicable() {
        return new BadRequestException(
                "Yêu cầu này chỉ có nội dung dạng chữ nên hệ thống không tự cập nhật được vào hồ sơ. "
                        + "Hãy từ chối và đề nghị cán bộ gửi lại theo đúng trường thông tin, "
                        + "hoặc Phòng TCCB sửa trực tiếp trên hồ sơ.");
    }

    /** Email và số điện thoại nằm ở tài khoản của chính cán bộ, không phải tài khoản người gửi yêu cầu. */
    private String applyContact(EmployeeProfile profile, Integer requestedBy, RequestedChange change) {
        String value = change.requestedValue().trim();
        validateContact(change.field(), value);
        User user = accountOf(profile, requestedBy);
        String oldValue;
        if (isEmailField(change.field())) {
            oldValue = user.getEmail();
            user.setEmail(value);
        } else {
            oldValue = user.getPhone();
            user.setPhone(value);
        }
        userRepository.save(user);
        return oldValue == null ? "" : oldValue;
    }

    private User accountOf(EmployeeProfile profile, Integer requestedBy) {
        Optional<User> linked = userEmployeeLinkRepository.findByEmployeeId(profile.getEmployeeId())
                .flatMap(link -> userRepository.findById(link.getUserId()));
        if (linked.isPresent()) {
            return linked.get();
        }
        return userRepository.findById(requestedBy)
                .filter(user -> user.getUsername() != null
                        && user.getUsername().equalsIgnoreCase(profile.getEmployeeCode()))
                .orElseThrow(() -> new BadRequestException(
                        "Cán bộ chưa có tài khoản liên kết với hồ sơ nên không cập nhật được email hoặc số điện thoại"));
    }

    private boolean isContactField(String field) {
        return isEmailField(field) || PHONE_FIELDS.contains(field.toLowerCase());
    }

    private boolean isEmailField(String field) {
        return "email".equalsIgnoreCase(field);
    }

    private void validateContact(String field, String value) {
        if (isEmailField(field)) {
            if (value.length() > 255 || !EMAIL_PATTERN.matcher(value).matches()) {
                throw new BadRequestException("Email không đúng định dạng");
            }
        } else if (!PHONE_PATTERN.matcher(value).matches()) {
            throw new BadRequestException("Số điện thoại không đúng định dạng");
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private boolean isForeignLanguageCertificate(String text) {
        if (text == null) return false;
        String lower = text.toLowerCase();
        return lower.contains("ielts")
                || lower.contains("toeic")
                || lower.contains("toefl")
                || lower.contains("tiếng anh")
                || lower.contains("ngoại ngữ")
                || lower.contains("cefr")
                || lower.contains("hsk")
                || lower.contains("jlpt");
    }

    private void syncTrainingAndLanguageRecords(EmployeeProfile profile, String val) {
        String schoolName = extractBetween(val, "do ", " cấp");
        if (schoolName == null || schoolName.isBlank()) {
            schoolName = "Cơ sở cấp chứng chỉ / đào tạo";
        }
        String major = extractAfterLabel(val, "Chuyên ngành:");
        if (major == null || major.isBlank()) {
            major = truncate(val, 255);
        }
        String cert = extractBefore(val, " do ");
        if (cert == null || cert.isBlank()) {
            cert = truncate(val, 255);
        }
        LocalDate issueDate = extractIsoDate(val);
        String finalCert = truncate(cert, 255);

        boolean existsTraining = trainingHistoryRepository.findByEmployeeId(profile.getEmployeeId())
                .stream()
                .anyMatch(t -> val.equals(t.getNotes()) || (finalCert != null && finalCert.equalsIgnoreCase(t.getCertificate())));
        if (!existsTraining) {
            TrainingHistory training = TrainingHistory.builder()
                    .employeeId(profile.getEmployeeId())
                    .schoolName(truncate(schoolName, 255))
                    .major(truncate(major, 255))
                    .fromDate(issueDate)
                    .toDate(issueDate)
                    .trainingType(val.toLowerCase().contains("chứng chỉ") ? "Bồi dưỡng / Chứng chỉ" : "Đào tạo")
                    .certificate(finalCert)
                    .notes(val)
                    .build();
            trainingHistoryRepository.save(training);
        }

        if (isForeignLanguageCertificate(val)) {
            syncForeignLanguageRecord(profile, val);
        }
    }

    private void syncForeignLanguageRecord(EmployeeProfile profile, String val) {
        String lower = val.toLowerCase();
        String language = "Tiếng Anh";
        if (lower.contains("tiếng nhật") || lower.contains("jlpt")) language = "Tiếng Nhật";
        else if (lower.contains("tiếng trung") || lower.contains("hsk")) language = "Tiếng Trung";
        else if (lower.contains("tiếng pháp")) language = "Tiếng Pháp";
        else if (lower.contains("tiếng hàn") || lower.contains("topik")) language = "Tiếng Hàn";
        else if (!lower.contains("tiếng anh") && !lower.contains("ielts") && !lower.contains("toeic") && !lower.contains("toefl")) {
            language = "Ngoại ngữ";
        }

        String level = extractLanguageLevel(val);
        String issuer = extractBetween(val, "do ", " cấp");
        if (issuer == null || issuer.isBlank()) {
            issuer = "Đơn vị khảo thí quốc tế";
        }
        LocalDate issueDate = extractIsoDate(val);
        int year = issueDate != null ? issueDate.getYear() : extractYear(val);
        String finalLanguage = truncate(language, 100);
        String finalLevel = truncate(level, 50);

        boolean existsLang = foreignLanguageRepository.findByEmployeeId(profile.getEmployeeId())
                .stream()
                .anyMatch(l -> finalLanguage.equalsIgnoreCase(l.getLanguage())
                        && finalLevel.equalsIgnoreCase(l.getLevel())
                        && Objects.equals(year, l.getYear()));
        if (!existsLang) {
            ForeignLanguage lang = ForeignLanguage.builder()
                    .employeeId(profile.getEmployeeId())
                    .language(finalLanguage)
                    .level(finalLevel)
                    .issuer(truncate(issuer, 255))
                    .year(year)
                    .build();
            foreignLanguageRepository.save(lang);
        }

        if (profile.getForeignLanguage() == null || profile.getForeignLanguage().isBlank()) {
            profile.setForeignLanguage(truncate(language + " (" + level + ")", 255));
        }
    }

    private String extractBetween(String text, String startToken, String endToken) {
        if (text == null) return null;
        String lower = text.toLowerCase();
        int s = lower.indexOf(startToken.toLowerCase());
        if (s < 0) return null;
        int from = s + startToken.length();
        int e = lower.indexOf(endToken.toLowerCase(), from);
        if (e <= from) return null;
        return text.substring(from, e).trim();
    }

    private String extractBefore(String text, String token) {
        if (text == null) return null;
        int idx = text.toLowerCase().indexOf(token.toLowerCase());
        if (idx <= 0) return null;
        return text.substring(0, idx).trim();
    }

    private String extractAfterLabel(String text, String label) {
        if (text == null) return null;
        int idx = text.toLowerCase().indexOf(label.toLowerCase());
        if (idx < 0) return null;
        String rest = text.substring(idx + label.length()).trim();
        int dot = rest.indexOf(". ");
        return dot > 0 ? rest.substring(0, dot).trim() : rest;
    }

    private LocalDate extractIsoDate(String text) {
        if (text == null) return null;
        Matcher m = Pattern.compile("\\b(19|20)\\d{2}-\\d{2}-\\d{2}\\b").matcher(text);
        if (m.find()) {
            try {
                return LocalDate.parse(m.group());
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    private int extractYear(String text) {
        if (text != null) {
            Matcher m = Pattern.compile("\\b(19|20)\\d{2}\\b").matcher(text);
            if (m.find()) {
                return Integer.parseInt(m.group());
            }
        }
        return LocalDate.now().getYear();
    }

    private String extractLanguageLevel(String text) {
        Matcher ielts = Pattern.compile("(?i)ielts[^0-9]*(\\d+(?:\\.\\d+)?)").matcher(text);
        if (ielts.find()) return "IELTS " + ielts.group(1);
        Matcher toeic = Pattern.compile("(?i)toeic[^0-9]*(\\d+)").matcher(text);
        if (toeic.find()) return "TOEIC " + toeic.group(1);
        Matcher toefl = Pattern.compile("(?i)toefl[^0-9]*(\\d+)").matcher(text);
        if (toefl.find()) return "TOEFL " + toefl.group(1);
        Matcher cefr = Pattern.compile("(?i)\\b([ABC][12])\\b").matcher(text);
        if (cefr.find()) return cefr.group(1).toUpperCase();
        return truncate(text, 50);
    }

    private String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max);
    }
}
