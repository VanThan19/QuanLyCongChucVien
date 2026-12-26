package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.BulkActionResponse;
import com.vanthan.congvienchuc.dto.request.BulkLockProfileEditRequest;
import com.vanthan.congvienchuc.dto.request.BulkUnlockProfileEditRequest;
import com.vanthan.congvienchuc.dto.response.EmployeeProfileDTO;
import com.vanthan.congvienchuc.dto.request.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.AuditLog;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.DuplicateResourceException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.exception.StaleDataException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import jakarta.annotation.PostConstruct;
import jakarta.persistence.criteria.Predicate;
import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import com.vanthan.congvienchuc.dto.request.UnlockProfileEditRequest;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.repository.UserRepository;

@Service
@Transactional(readOnly = true)
public class EmployeeProfileServiceImpl implements EmployeeProfileService {

    private static final Set<String> ALLOWED_IMAGE_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");
    private static final long MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

    private static final String PORTRAIT_SECTION = "Ảnh chân dung";
    private static final DateTimeFormatter DATE_TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");

    private static final String AUDIT_ENTITY = "EmployeeProfile";
    private static final String AUDIT_CREATE = "CREATE";
    private static final String AUDIT_UNLOCK = "UNLOCK_PROFILE";
    private static final String AUDIT_LOCK = "LOCK_PROFILE";
    private static final String AUDIT_SUBMIT = "SUBMIT_PROFILE";
    private static final String AUDIT_APPROVE = "APPROVE_PROFILE";
    private static final String AUDIT_REJECT = "REJECT_PROFILE";
    private static final String AUDIT_DELETE = "DELETE_PROFILE";
    private static final String AUDIT_RESTORE = "RESTORE_PROFILE";

    private final EmployeeProfileRepository employeeProfileRepository;
    private final UserEmployeeLinkRepository userEmployeeLinkRepository;
    private final EmployeeAccess employeeAccess;
    private final EmployeeProfileMapper employeeProfileMapper;
    private final AuditLogService auditLogService;
    private final ProfileEditTracker profileEditTracker;
    private final UserRepository userRepository;

    public EmployeeProfileServiceImpl(
            EmployeeProfileRepository employeeProfileRepository,
            UserEmployeeLinkRepository userEmployeeLinkRepository,
            EmployeeAccess employeeAccess,
            EmployeeProfileMapper employeeProfileMapper,
            AuditLogService auditLogService,
            ProfileEditTracker profileEditTracker,
            UserRepository userRepository) {
        this.userRepository = userRepository;
        this.employeeProfileRepository = employeeProfileRepository;
        this.userEmployeeLinkRepository = userEmployeeLinkRepository;
        this.employeeAccess = employeeAccess;
        this.employeeProfileMapper = employeeProfileMapper;
        this.auditLogService = auditLogService;
        this.profileEditTracker = profileEditTracker;
    }

    @Value("${app.upload.portrait-dir:uploads/portraits}")
    private String portraitDir;


    private Path portraitPath;

    @PostConstruct
    public void initPortraitDir() {
        this.portraitPath = Paths.get(portraitDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.portraitPath);
        } catch (IOException e) {
            throw new IllegalStateException("Không thể khởi tạo thư mục lưu trữ ảnh chân dung: " + portraitPath, e);
        }
    }

    @Override
    public Page<EmployeeProfileDTO> getAll(
            String keyword,
            Integer unitId,
            ProfileStatus profileStatus,
            Pageable pageable) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        // Trưởng đơn vị chỉ xem được đơn vị mình, dù gửi lên mã đơn vị nào
        Integer visibleUnitId = employeeAccess.seesAll(currentUser) ? unitId : currentUser.getUser().getUnitId();
        if (visibleUnitId == null && !employeeAccess.seesAll(currentUser)) {
            return Page.empty(pageable);
        }
        String normalizedKeyword = keyword == null || keyword.isBlank() ? null : keyword.trim();
        Specification<EmployeeProfile> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isFalse(root.get("deleted")));
            if (visibleUnitId != null) {
                predicates.add(cb.equal(root.get("unitId"), visibleUnitId));
            }
            if (profileStatus != null) {
                predicates.add(cb.equal(root.get("profileStatus"), profileStatus));
            }
            if (normalizedKeyword != null) {
                String like = "%" + escapeLike(normalizedKeyword.toLowerCase(Locale.ROOT)) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("birthName")), like, '\\'),
                        cb.like(cb.lower(root.get("employeeCode")), like, '\\'),
                        cb.like(cb.lower(cb.coalesce(root.get("currentPosition"), cb.literal(""))), like, '\\'),
                        cb.like(cb.lower(cb.coalesce(root.get("identityNumber"), cb.literal(""))), like, '\\')));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        return employeeProfileRepository.findAll(spec, pageable).map(employeeProfileMapper::toDto);
    }

    @Override
    public EmployeeProfileDTO getById(Integer id) {
        EmployeeProfileDTO dto = employeeProfileMapper.toDto(findActiveOrThrow(id));
        if (dto.getProfileStatus() == ProfileStatus.REJECTED) {
            dto.setRejectReason(auditLogService.findLatest(AUDIT_ENTITY, String.valueOf(id), AUDIT_REJECT)
                    .map(AuditLog::getNewData)
                    .orElse(null));
        }
        return dto;
    }

    @Override
    @Transactional
    public EmployeeProfileDTO create(EmployeeProfileRequest request) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        boolean employeeOnly = currentUser.getRoleCodes().contains("EMPLOYEE")
                && currentUser.getRoleCodes().stream().noneMatch(role -> role.equals("HR_MANAGER")
                || role.equals("HR_OFFICER"));
        if (employeeOnly) {
            return createOwn(currentUser, request);
        }
        if (request.getUnitId() == null) {
            throw new BadRequestException("Đơn vị không được để trống");
        }
        if (request.getStaffCategory() == null) {
            throw new BadRequestException("Vui lòng chọn cán bộ là công chức hay viên chức");
        }
        ensureEmployeeCodeAvailable(request.getEmployeeCode(), null);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(employeeProfileMapper.toEntity(request));
        writeAuditLog(saved.getEmployeeId(), AUDIT_CREATE, "Lập hồ sơ " + nameOf(saved));
        return employeeProfileMapper.toDto(saved);
    }

    @Override
    @Transactional
    public EmployeeProfileDTO update(Integer id, EmployeeProfileRequest request) {
        if (!employeeAccess.canUpdate(id)) {
            throw new ForbiddenException("Hồ sơ đã được duyệt hoặc đang khóa. Cần được Trưởng đơn vị hoặc Phòng TCCB mở quyền chỉnh sửa.");
        }
        EmployeeProfile entity = employeeProfileRepository.findActiveByIdForUpdate(id)
                .orElseThrow(() -> notFound(id));
        requireLatestContent(entity, request);
        Map<String, String> before = ProfileSnapshot.of(entity);
        if (employeeAccess.isStaffFor(id)) {
            if (request.getUnitId() != null && !request.getUnitId().equals(entity.getUnitId())) {
                throw new BadRequestException("Không đổi đơn vị khi sửa hồ sơ. Trưởng phòng TCCB phải dùng chức năng Điều chuyển kèm số quyết định.");
            }
            request.setUnitId(entity.getUnitId());
            if (request.getStaffCategory() == null) {
                request.setStaffCategory(entity.getStaffCategory());
            }
        } else {
            keepHrOnlyValues(entity, request);
            entity.setProfileStatus(ProfileEditTracker.statusAfterOwnEdit(entity.getProfileStatus()));
        }
        ensureEmployeeCodeAvailable(request.getEmployeeCode(), id);
        employeeProfileMapper.updateEntity(entity, request);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(entity);
        profileEditTracker.contentChanged(saved, before);
        return employeeProfileMapper.toDto(saved);
    }

    /** Lưu hồ sơ ghi đè toàn bộ các trường, nên form mở từ trước khi người khác sửa không được lưu. */
    private void requireLatestContent(EmployeeProfile entity, EmployeeProfileRequest request) {
        if (request.getContentVersion() != null
                && !request.getContentVersion().equals(ProfileSnapshot.version(entity))) {
            throw new StaleDataException("Hồ sơ này vừa được người khác sửa sau khi bạn mở nên chưa lưu được. "
                    + "Hãy tải lại trang để xem nội dung mới rồi sửa tiếp.");
        }
    }

    /** Mã cán bộ, đơn vị, loại cán bộ và nhận xét của cơ quan do Phòng TCCB quản lý, cán bộ gửi lên giá trị khác thì bỏ qua. */
    private void keepHrOnlyValues(EmployeeProfile entity, EmployeeProfileRequest request) {
        request.setEmployeeCode(entity.getEmployeeCode());
        request.setUnitId(entity.getUnitId());
        request.setStaffCategory(entity.getStaffCategory());
        request.setAgencyAssessment(entity.getAgencyAssessment());
    }

    @Override
    @Transactional
    public EmployeeProfileDTO submitProfile(Integer id) {
        if (!employeeAccess.canView(id)) {
            throw new ForbiddenException("Bạn không có quyền truy cập hồ sơ này");
        }
        EmployeeProfile entity = findActiveOrThrow(id);
        if (entity.getProfileStatus() == ProfileStatus.PENDING) {
            throw new BadRequestException("Hồ sơ đã được nộp và đang chờ thẩm tra");
        }
        if (entity.getProfileStatus() == ProfileStatus.APPROVED) {
            if (entity.getEditWindowUntil() == null || entity.getEditWindowUntil().isBefore(LocalDateTime.now())) {
                throw new BadRequestException("Hồ sơ đã được phê duyệt và cổng chỉnh sửa hiện đang đóng");
            }
        }
        List<String> missingFields = missingRequiredFields(entity);
        if (!missingFields.isEmpty()) {
            throw new BadRequestException(
                    "Chưa thể nộp hồ sơ thẩm tra. Vui lòng điền đầy đủ các trường bắt buộc (Mẫu 2C): "
                            + String.join(", ", missingFields));
        }
        entity.setProfileStatus(ProfileStatus.PENDING);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(entity);
        writeAuditLog(id, AUDIT_SUBMIT, "Nộp hồ sơ để thẩm tra");
        return employeeProfileMapper.toDto(saved);
    }

    private List<String> missingRequiredFields(EmployeeProfile entity) {
        List<String> missingFields = new ArrayList<>();
        if (isBlank(entity.getBirthName())) missingFields.add("Họ và tên khai sinh");
        if (entity.getDateOfBirth() == null) missingFields.add("Ngày sinh");
        if (isBlank(entity.getGender())) missingFields.add("Giới tính");
        if (isBlank(entity.getBirthPlace())) missingFields.add("Nơi sinh");
        if (isBlank(entity.getHometown())) missingFields.add("Quê quán");
        if (isBlank(entity.getPermanentAddress())) missingFields.add("Hộ khẩu thường trú");
        if (isBlank(entity.getIdentityNumber())) missingFields.add("Số CCCD");
        return missingFields;
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private void writeAuditLog(Integer employeeId, String actionName, String newData) {
        auditLogService.logChange(employeeAccess.requireUser().getUser().getUserId(),
                actionName, AUDIT_ENTITY, String.valueOf(employeeId), null, newData, null);
    }

    @Override
    @Transactional
    public EmployeeProfileDTO approveProfile(Integer id) {
        EmployeeProfile entity = findActiveOrThrow(id);
        requirePending(entity, "phê duyệt");
        requireOtherReviewer(id);
        List<String> missingFields = missingRequiredFields(entity);
        if (!missingFields.isEmpty()) {
            throw new BadRequestException("Chưa thể phê duyệt, hồ sơ còn thiếu: " + String.join(", ", missingFields)
                    + ". Hãy trả lại để cán bộ bổ sung.");
        }
        if (entity.getStaffCategory() == null) {
            throw new BadRequestException("Chưa thể phê duyệt, hồ sơ chưa ghi là công chức hay viên chức. Hãy bấm Sửa hồ sơ để chọn rồi duyệt lại.");
        }
        entity.setProfileStatus(ProfileStatus.APPROVED);
        // Tự động đóng cổng sửa sau khi duyệt xong
        entity.setEditWindowUntil(null);
        entity.setEditUnlockedBy(null);
        entity.setEditUnlockReason(null);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(entity);
        writeAuditLog(id, AUDIT_APPROVE, "Phê duyệt hồ sơ");
        return employeeProfileMapper.toDto(saved);
    }

    @Override
    @Transactional
    public EmployeeProfileDTO rejectProfile(Integer id, String reason) {
        EmployeeProfile entity = findActiveOrThrow(id);
        requirePending(entity, "trả lại");
        if (isBlank(reason)) {
            throw new BadRequestException("Vui lòng nhập lý do trả lại để cán bộ biết cần bổ sung gì.");
        }
        entity.setProfileStatus(ProfileStatus.REJECTED);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(entity);
        writeAuditLog(id, AUDIT_REJECT, reason.trim());
        EmployeeProfileDTO dto = employeeProfileMapper.toDto(saved);
        dto.setRejectReason(reason.trim());
        return dto;
    }

    private void requirePending(EmployeeProfile entity, String action) {
        if (entity.getProfileStatus() != ProfileStatus.PENDING) {
            throw new BadRequestException("Chỉ " + action + " được hồ sơ đã nộp và đang chờ thẩm tra.");
        }
    }

    /** Người lập hồ sơ và người duyệt phải khác nhau. */
    private void requireOtherReviewer(Integer employeeId) {
        CustomUserDetails reviewer = employeeAccess.requireUser();
        if (Objects.equals(employeeId, employeeAccess.employeeIdOf(reviewer))) {
            throw new ForbiddenException("Bạn không được tự duyệt hồ sơ của chính mình.");
        }
        String entityId = String.valueOf(employeeId);
        AuditLog submitted = auditLogService.findLatest(AUDIT_ENTITY, entityId, AUDIT_SUBMIT).orElse(null);
        if (submitted == null || !Objects.equals(submitted.getUserId(), reviewer.getUser().getUserId())) {
            return;
        }
        // Lần nộp đã được duyệt trước đây không còn liên quan tới lần duyệt này
        boolean alreadyReviewed = auditLogService.findLatest(AUDIT_ENTITY, entityId, AUDIT_APPROVE)
                .filter(approved -> approved.getAuditLogId() > submitted.getAuditLogId())
                .isPresent();
        if (!alreadyReviewed) {
            throw new ForbiddenException("Bạn là người nộp hồ sơ này nên không được tự duyệt. Hãy để người khác của Phòng TCCB duyệt.");
        }
    }

    @Override
    @Transactional
    public EmployeeProfileDTO unlockProfileEdit(Integer id, UnlockProfileEditRequest request) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        EmployeeProfile entity = findActiveOrThrow(id);

        if (!employeeAccess.canManageEditWindow(id)) {
            throw new ForbiddenException("Bạn không có quyền mở cổng chỉnh sửa hồ sơ này");
        }

        LocalDateTime deadline;
        if (request != null && request.getUntilDate() != null) {
            deadline = request.getUntilDate();
        } else {
            int days = (request != null && request.getDays() != null && request.getDays() > 0) ? request.getDays() : 7;
            deadline = LocalDateTime.now().plusDays(days);
        }

        entity.setEditWindowUntil(deadline);
        entity.setEditUnlockedBy(currentUser.getUser().getUserId());
        entity.setEditUnlockReason(request != null && request.getReason() != null && !request.getReason().isBlank()
                ? request.getReason().trim()
                : "Cho phép rà soát và cập nhật hồ sơ");

        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(entity);
        writeAuditLog(id, AUDIT_UNLOCK, nameOf(saved) + ": mở cổng sửa đến " + deadline.format(DATE_TIME_FORMAT)
                + ". Lý do: " + saved.getEditUnlockReason());
        return employeeProfileMapper.toDto(saved);
    }

    @Override
    @Transactional
    public EmployeeProfileDTO lockProfileEdit(Integer id) {
        EmployeeProfile entity = findActiveOrThrow(id);

        if (!employeeAccess.canManageEditWindow(id)) {
            throw new ForbiddenException("Bạn không có quyền khóa cổng chỉnh sửa hồ sơ này");
        }

        entity.setEditWindowUntil(null);
        entity.setEditUnlockedBy(null);
        entity.setEditUnlockReason(null);

        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(entity);
        writeAuditLog(id, AUDIT_LOCK, nameOf(saved) + ": đóng cổng sửa");
        return employeeProfileMapper.toDto(saved);
    }

    @Override
    @Transactional
    public BulkActionResponse bulkUnlockProfileEdit(BulkUnlockProfileEditRequest request) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        // Không ai tự mở cổng cho mình, kể cả khi mở cho cả đơn vị
        Integer ownEmployeeId = employeeAccess.employeeIdOf(currentUser);
        List<EmployeeProfile> targets = bulkTargets(currentUser, request.getUnitId(), request.getEmployeeIds(), "mở").stream()
                .filter(profile -> !profile.getEmployeeId().equals(ownEmployeeId))
                .toList();

        LocalDateTime deadline = request.getUntilDate() != null ? request.getUntilDate()
                : LocalDateTime.now().plusDays(request.getDays() != null && request.getDays() > 0 ? request.getDays() : 7);
        String reason = isBlank(request.getReason()) ? "Cho phép rà soát và cập nhật hồ sơ" : request.getReason().trim();

        int affected = 0;
        if (!targets.isEmpty()) {
            affected = employeeProfileRepository.bulkUnlockByIds(
                    idsOf(targets), deadline, currentUser.getUser().getUserId(), reason);
            logBulk(AUDIT_UNLOCK, targets, "Mở cổng sửa đến " + deadline.format(DATE_TIME_FORMAT) + ". Lý do: " + reason);
        }
        return BulkActionResponse.builder()
                .affectedCount(affected)
                .message("Đã mở cổng chỉnh sửa thành công cho " + affected + " cán bộ")
                .build();
    }

    @Override
    @Transactional
    public BulkActionResponse bulkLockProfileEdit(BulkLockProfileEditRequest request) {
        List<EmployeeProfile> targets = bulkTargets(
                employeeAccess.requireUser(), request.getUnitId(), request.getEmployeeIds(), "khóa");
        int affected = 0;
        if (!targets.isEmpty()) {
            affected = employeeProfileRepository.bulkLockByIds(idsOf(targets));
            logBulk(AUDIT_LOCK, targets, "Đóng cổng sửa");
        }
        return BulkActionResponse.builder()
                .affectedCount(affected)
                .message("Đã khóa cổng chỉnh sửa thành công cho " + affected + " cán bộ")
                .build();
    }

    /** Hồ sơ được mở hoặc khóa cổng hàng loạt. Trưởng đơn vị chỉ làm được với hồ sơ trong đơn vị mình. */
    private List<EmployeeProfile> bulkTargets(
            CustomUserDetails currentUser, Integer unitId, List<Integer> employeeIds, String action) {
        List<Integer> requestedIds = employeeIds == null ? List.of() : employeeIds;
        // Người kiêm nhiệm Phòng TCCB làm việc với toàn cơ quan
        if (employeeAccess.isStaff(currentUser)) {
            if (!requestedIds.isEmpty()) {
                return employeeProfileRepository.findAllById(requestedIds).stream()
                        .filter(profile -> !profile.isDeleted())
                        .toList();
            }
            if (unitId == null) {
                throw new BadRequestException("Cần cung cấp danh sách cán bộ hoặc mã đơn vị để " + action + " cổng");
            }
            return employeeProfileRepository.findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(unitId);
        }

        if (!currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            throw new ForbiddenException("Bạn không có quyền " + action + " cổng chỉnh sửa hồ sơ");
        }
        Integer ownUnitId = currentUser.getUser().getUnitId();
        if (ownUnitId == null) {
            throw new ForbiddenException("Tài khoản chưa được gán vào đơn vị nào");
        }
        if (unitId != null && !unitId.equals(ownUnitId)) {
            throw new ForbiddenException("Bạn chỉ có quyền " + action + " cổng cho đơn vị của mình");
        }
        return employeeProfileRepository.findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(ownUnitId).stream()
                .filter(profile -> requestedIds.isEmpty() || requestedIds.contains(profile.getEmployeeId()))
                .toList();
    }

    private List<Integer> idsOf(List<EmployeeProfile> profiles) {
        return profiles.stream().map(EmployeeProfile::getEmployeeId).toList();
    }

    /** Một lần làm hàng loạt ghi một dòng nhật ký, kèm mã của mọi cán bộ được áp dụng. */
    private void logBulk(String action, List<EmployeeProfile> targets, String detail) {
        String codes = targets.stream().map(EmployeeProfile::getEmployeeCode).collect(Collectors.joining(", "));
        auditLogService.logByCurrentUser(action, AUDIT_ENTITY, null, null,
                detail + ". Áp dụng cho " + targets.size() + " hồ sơ: " + codes);
    }

    @Override
    @Transactional
    public void delete(Integer id) {
        EmployeeProfile entity = findActiveOrThrow(id);
        entity.setDeleted(true);
        entity.setDeletedAt(LocalDateTime.now());
        employeeProfileRepository.saveAndFlush(entity);
        lockAccount(entity);
        writeAuditLog(id, AUDIT_DELETE, "Xóa hồ sơ " + nameOf(entity));
    }

    @Override
    @Transactional
    public EmployeeProfileDTO restore(String employeeCode) {
        String code = employeeCode.trim();
        EmployeeProfile entity = employeeProfileRepository.findByEmployeeCodeIgnoreCase(code)
                .filter(EmployeeProfile::isDeleted)
                .orElseThrow(() -> new ResourceNotFoundException("Không có hồ sơ đã xóa nào mang mã cán bộ " + code));
        entity.setDeleted(false);
        entity.setDeletedAt(null);
        entity.setLeaveType(null);
        entity.setLeaveDate(null);
        entity.setLeaveDecisionNumber(null);
        entity.setProfileStatus(ProfileStatus.DRAFT);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(entity);
        String accountNote = unlockAccount(saved);
        writeAuditLog(saved.getEmployeeId(), AUDIT_RESTORE, "Khôi phục hồ sơ " + nameOf(saved) + accountNote);
        return employeeProfileMapper.toDto(saved);
    }

    /** Tạo hoặc cập nhật đúng hồ sơ có mã cán bộ trùng username. */
    /** Hồ sơ đã rời danh sách thì tài khoản của người đó không đăng nhập được nữa. */
    private void lockAccount(EmployeeProfile profile) {
        accountOf(profile).ifPresent(user -> {
            user.setActive(false);
            userRepository.save(user);
        });
    }

    private Optional<User> accountOf(EmployeeProfile profile) {
        return userEmployeeLinkRepository.findByEmployeeId(profile.getEmployeeId())
                .flatMap(link -> userRepository.findById(link.getUserId()))
                .or(() -> userRepository.findByUsernameWithRoles(profile.getEmployeeCode()));
    }

    /**
     * Mở lại tài khoản của hồ sơ vừa khôi phục. Đơn vị đã có trưởng đơn vị khác thì gỡ vai trò cũ.
     *
     * @return phần ghi thêm vào nhật ký, rỗng nếu không có tài khoản nào bị khóa
     */
    private String unlockAccount(EmployeeProfile profile) {
        User user = accountOf(profile).orElse(null);
        if (user == null || user.isActive()) {
            return "";
        }
        String note = ", mở lại tài khoản " + user.getUsername();
        if (UnitManagers.isManager(user)
                && UnitManagers.other(userRepository.findAll(), user.getUnitId(), user.getUserId()).isPresent()) {
            user.getRoles().removeIf(role -> UnitManagers.ROLE.equals(role.getRoleCode()));
            note += " (đơn vị đã có trưởng đơn vị khác nên gỡ vai trò cũ)";
        }
        user.setActive(true);
        userRepository.save(user);
        return note;
    }

    private EmployeeProfileDTO createOwn(CustomUserDetails currentUser, EmployeeProfileRequest request) {
        String code = request.getEmployeeCode() == null ? "" : request.getEmployeeCode().trim();
        if (!code.equalsIgnoreCase(currentUser.getUsername())) {
            throw new ForbiddenException("Bạn chỉ được tạo hồ sơ của chính mình");
        }

        Optional<UserEmployeeLink> link = userEmployeeLinkRepository.findByUserId(currentUser.getUser().getUserId());
        if (link.isPresent()) {
            EmployeeProfile linked = employeeProfileRepository.findById(link.get().getEmployeeId())
                    .orElseThrow(() -> new ForbiddenException("Bạn chỉ được tạo hồ sơ của chính mình"));
            if (!code.equalsIgnoreCase(linked.getEmployeeCode())) {
                throw new ForbiddenException("Bạn chỉ được tạo hồ sơ của chính mình");
            }
            return saveOwn(currentUser, linked, request);
        }

        Optional<EmployeeProfile> byCode = employeeProfileRepository.findByEmployeeCodeIgnoreCase(code);
        if (byCode.isPresent()) {
            EmployeeProfile existing = byCode.get();
            Optional<UserEmployeeLink> owner = userEmployeeLinkRepository.findByEmployeeId(existing.getEmployeeId());
            if (owner.isPresent() && !owner.get().getUserId().equals(currentUser.getUser().getUserId())) {
                throw new ForbiddenException("Bạn chỉ được tạo hồ sơ của chính mình");
            }
            return saveOwn(currentUser, existing, request);
        }

        Integer accountUnitId = currentUser.getUser().getUnitId();
        if (accountUnitId == null) {
            throw new BadRequestException("Tài khoản chưa được gán đơn vị. Vui lòng liên hệ Quản trị hệ thống.");
        }
        request.setUnitId(accountUnitId);
        request.setStaffCategory(null);
        request.setAgencyAssessment(null);
        EmployeeProfile created = employeeProfileMapper.toEntity(request);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(created);
        writeAuditLog(saved.getEmployeeId(), AUDIT_CREATE, "Lập hồ sơ " + nameOf(saved));
        attachLink(currentUser, saved.getEmployeeId());
        return employeeProfileMapper.toDto(saved);
    }

    private EmployeeProfileDTO saveOwn(
            CustomUserDetails currentUser,
            EmployeeProfile entity,
            EmployeeProfileRequest request) {
        if (entity.isDeleted()) {
            throw new ForbiddenException("Hồ sơ của bạn đã bị xóa. Vui lòng liên hệ Phòng TCCB để khôi phục.");
        }
        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Hồ sơ đã được duyệt hoặc đang khóa. Cần được Trưởng đơn vị hoặc Phòng TCCB mở quyền chỉnh sửa.");
        }
        requireLatestContent(entity, request);
        Map<String, String> before = ProfileSnapshot.of(entity);
        ProfileStatus nextStatus = ProfileEditTracker.statusAfterOwnEdit(entity.getProfileStatus());
        keepHrOnlyValues(entity, request);
        employeeProfileMapper.updateEntity(entity, request);
        entity.setProfileStatus(nextStatus);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(entity);
        profileEditTracker.contentChanged(saved, before);
        attachLink(currentUser, saved.getEmployeeId());
        return employeeProfileMapper.toDto(saved);
    }

    private void attachLink(CustomUserDetails currentUser, Integer employeeId) {
        Integer userId = currentUser.getUser().getUserId();
        if (userEmployeeLinkRepository.findByUserId(userId).isPresent()) {
            return;
        }
        UserEmployeeLink link = new UserEmployeeLink();
        link.setUserId(userId);
        link.setEmployeeId(employeeId);
        link.setCreatedAt(LocalDateTime.now());
        userEmployeeLinkRepository.save(link);
    }

    private EmployeeProfile findActiveOrThrow(Integer id) {
        return employeeProfileRepository.findActiveById(id).orElseThrow(() -> notFound(id));
    }

    private ResourceNotFoundException notFound(Integer id) {
        return new ResourceNotFoundException("Không tìm thấy hồ sơ cán bộ với mã " + id);
    }

    private String nameOf(EmployeeProfile profile) {
        return profile.getEmployeeCode() + " " + profile.getBirthName();
    }

    private void ensureEmployeeCodeAvailable(String employeeCode, Integer excludeId) {
        String normalized = employeeCode == null ? "" : employeeCode.trim();
        boolean duplicated = excludeId == null
                ? employeeProfileRepository.existsByEmployeeCodeIgnoreCase(normalized)
                : employeeProfileRepository.existsByEmployeeCodeIgnoreCaseAndEmployeeIdNot(normalized, excludeId);
        if (duplicated) {
            throw new DuplicateResourceException(employeeProfileRepository.findByEmployeeCodeIgnoreCase(normalized)
                    .filter(EmployeeProfile::isDeleted)
                    .map(deleted -> "Mã cán bộ " + normalized + " thuộc hồ sơ đã xóa của " + deleted.getBirthName())
                    .orElse("Mã cán bộ đã tồn tại: " + normalized));
        }
    }

    /** Escape ký tự đặc biệt của LIKE để tìm đúng chuỗi người dùng nhập. */
    private String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    @Override
    @Transactional
    public EmployeeProfileDTO uploadPortrait(Integer id, MultipartFile file) {
        EmployeeProfile entity = findActiveOrThrow(id);

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn file ảnh để tải lên");
        }

        if (file.getSize() > MAX_IMAGE_SIZE) {
            throw new IllegalArgumentException("Dung lượng ảnh tối đa là 5MB");
        }

        String originalFilename = StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(), "portrait.jpg"));
        String extension = getFileExtension(originalFilename).toLowerCase();
        if (!ALLOWED_IMAGE_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException("Chỉ chấp nhận file ảnh định dạng JPG, JPEG, PNG, WEBP");
        }

        deleteOldPortraitFiles(id);

        String storedFileName = "portrait_emp_" + id + "_" + System.currentTimeMillis() + "." + extension;
        Path targetLocation = this.portraitPath.resolve(storedFileName);

        try {
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new IllegalStateException("Lỗi khi lưu trữ ảnh chân dung trên máy chủ", e);
        }

        String before = entity.getPortraitPhoto() == null ? null : "ảnh cũ";
        entity.setPortraitPhoto("/api/employees/" + id + "/portrait");
        EmployeeProfile saved = employeeProfileRepository.save(entity);
        profileEditTracker.sectionChanged(id, PORTRAIT_SECTION, before, "ảnh mới " + originalFilename);
        return employeeProfileMapper.toDto(saved);
    }

    @Override
    public Resource loadPortraitAsResource(Integer id) {
        EmployeeProfile entity = findActiveOrThrow(id);
        if (entity.getPortraitPhoto() == null || entity.getPortraitPhoto().isBlank()) {
            throw new ResourceNotFoundException("Cán bộ chưa có ảnh chân dung");
        }

        Path imagePath = findLatestPortraitFile(id);
        if (imagePath == null || !Files.exists(imagePath)) {
            throw new ResourceNotFoundException("Không tìm thấy file ảnh chân dung trên máy chủ");
        }

        try {
            Resource resource = new UrlResource(imagePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new ResourceNotFoundException("Không thể đọc file ảnh chân dung");
            }
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Đường dẫn file ảnh chân dung không hợp lệ");
        }
    }

    @Override
    @Transactional
    public EmployeeProfileDTO deletePortrait(Integer id) {
        EmployeeProfile entity = findActiveOrThrow(id);
        deleteOldPortraitFiles(id);
        entity.setPortraitPhoto(null);
        EmployeeProfile saved = employeeProfileRepository.save(entity);
        profileEditTracker.sectionChanged(id, PORTRAIT_SECTION, "ảnh cũ", null);
        return employeeProfileMapper.toDto(saved);
    }

    private void deleteOldPortraitFiles(Integer id) {
        String prefix = "portrait_emp_" + id + "_";
        try (DirectoryStream<Path> stream = Files.newDirectoryStream(this.portraitPath, prefix + "*")) {
            for (Path path : stream) {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                }
            }
        } catch (IOException ignored) {
        }
    }

    private Path findLatestPortraitFile(Integer id) {
        String prefix = "portrait_emp_" + id + "_";
        Path latestPath = null;
        try (DirectoryStream<Path> stream = Files.newDirectoryStream(this.portraitPath, prefix + "*")) {
            for (Path path : stream) {
                latestPath = path;
            }
        } catch (IOException ignored) {
        }
        return latestPath;
    }

    private String getFileExtension(String filename) {
        int dotIndex = filename.lastIndexOf('.');
        return (dotIndex > 0 && dotIndex < filename.length() - 1) ? filename.substring(dotIndex + 1) : "";
    }
}

