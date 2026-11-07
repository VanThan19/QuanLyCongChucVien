package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.EmployeeProfileDTO;
import com.vanthan.congvienchuc.dto.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.exception.DuplicateResourceException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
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
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class EmployeeProfileServiceImpl implements EmployeeProfileService {

    private static final Set<String> ALLOWED_IMAGE_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");
    private static final long MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

    private final EmployeeProfileRepository employeeProfileRepository;
    private final UserEmployeeLinkRepository userEmployeeLinkRepository;
    private final EmployeeAccess employeeAccess;
    private final EmployeeProfileMapper employeeProfileMapper;

    public EmployeeProfileServiceImpl(
            EmployeeProfileRepository employeeProfileRepository,
            UserEmployeeLinkRepository userEmployeeLinkRepository,
            EmployeeAccess employeeAccess,
            EmployeeProfileMapper employeeProfileMapper) {
        this.employeeProfileRepository = employeeProfileRepository;
        this.userEmployeeLinkRepository = userEmployeeLinkRepository;
        this.employeeAccess = employeeAccess;
        this.employeeProfileMapper = employeeProfileMapper;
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
        String normalizedKeyword = keyword == null || keyword.isBlank() ? null : keyword.trim();
        Specification<EmployeeProfile> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isFalse(root.get("deleted")));
            if (unitId != null) {
                predicates.add(cb.equal(root.get("unitId"), unitId));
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
        return employeeProfileMapper.toDto(findActiveOrThrow(id));
    }

    @Override
    @Transactional
    public EmployeeProfileDTO create(EmployeeProfileRequest request) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        boolean employeeOnly = currentUser.getRoleCodes().contains("EMPLOYEE")
                && currentUser.getRoleCodes().stream().noneMatch(role -> role.equals("ADMIN")
                || role.equals("HR_MANAGER")
                || role.equals("HR_OFFICER"));
        if (employeeOnly) {
            return createOwn(currentUser, request);
        }
        requireUnit(request);
        ensureEmployeeCodeAvailable(request.getEmployeeCode(), null);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(employeeProfileMapper.toEntity(request));
        return employeeProfileMapper.toDto(saved);
    }

    @Override
    @Transactional
    public EmployeeProfileDTO update(Integer id, EmployeeProfileRequest request) {
        if (!employeeAccess.canUpdate(id)) {
            throw new ForbiddenException("Bạn chỉ được sửa hồ sơ của chính mình");
        }
        EmployeeProfile entity = findActiveOrThrow(id);
        ensureEmployeeCodeAvailable(request.getEmployeeCode(), id);
        employeeProfileMapper.updateEntity(entity, request);
        return employeeProfileMapper.toDto(employeeProfileRepository.saveAndFlush(entity));
    }

    @Override
    @Transactional
    public EmployeeProfileDTO submitProfile(Integer id) {
        if (!employeeAccess.canUpdate(id)) {
            throw new ForbiddenException("Bạn chỉ có quyền nộp hồ sơ của chính mình");
        }
        EmployeeProfile entity = findActiveOrThrow(id);
        if (entity.getProfileStatus() == ProfileStatus.PENDING) {
            throw new IllegalStateException("Hồ sơ đã được nộp và đang chờ thẩm tra");
        }
        if (entity.getProfileStatus() == ProfileStatus.APPROVED) {
            throw new IllegalStateException("Hồ sơ đã được phê duyệt chính thức trước đó");
        }
        entity.setProfileStatus(ProfileStatus.PENDING);
        return employeeProfileMapper.toDto(employeeProfileRepository.saveAndFlush(entity));
    }

    @Override
    @Transactional
    public EmployeeProfileDTO approveProfile(Integer id) {
        EmployeeProfile entity = findActiveOrThrow(id);
        entity.setProfileStatus(ProfileStatus.APPROVED);
        return employeeProfileMapper.toDto(employeeProfileRepository.saveAndFlush(entity));
    }

    @Override
    @Transactional
    public EmployeeProfileDTO rejectProfile(Integer id, String reason) {
        EmployeeProfile entity = findActiveOrThrow(id);
        entity.setProfileStatus(ProfileStatus.REJECTED);
        return employeeProfileMapper.toDto(employeeProfileRepository.saveAndFlush(entity));
    }

    @Override
    @Transactional
    public void delete(Integer id) {
        EmployeeProfile entity = findActiveOrThrow(id);
        entity.setDeleted(true);
        entity.setDeletedAt(LocalDateTime.now());
        employeeProfileRepository.saveAndFlush(entity);
    }

    /** Tạo hoặc khôi phục đúng hồ sơ có mã cán bộ trùng username. */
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

        requireUnit(request, null, currentUser);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(employeeProfileMapper.toEntity(request));
        attachLink(currentUser, saved.getEmployeeId());
        return employeeProfileMapper.toDto(saved);
    }

    private EmployeeProfileDTO saveOwn(
            CustomUserDetails currentUser,
            EmployeeProfile entity,
            EmployeeProfileRequest request) {
        requireUnit(request, entity.getUnitId(), currentUser);
        entity.setDeleted(false);
        entity.setDeletedAt(null);
        employeeProfileMapper.updateEntity(entity, request);
        EmployeeProfile saved = employeeProfileRepository.saveAndFlush(entity);
        attachLink(currentUser, saved.getEmployeeId());
        return employeeProfileMapper.toDto(saved);
    }

    private void requireUnit(EmployeeProfileRequest request) {
        requireUnit(request, null, null);
    }

    private void requireUnit(EmployeeProfileRequest request, Integer existingUnitId, CustomUserDetails currentUser) {
        if (request.getUnitId() == null && existingUnitId != null) {
            request.setUnitId(existingUnitId);
        }
        if (request.getUnitId() == null && currentUser != null) {
            request.setUnitId(currentUser.getUser().getUnitId());
        }
        if (request.getUnitId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đơn vị không được để trống");
        }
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
        return employeeProfileRepository.findActiveById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy hồ sơ cán bộ với mã " + id));
    }

    private void ensureEmployeeCodeAvailable(String employeeCode, Integer excludeId) {
        String normalized = employeeCode == null ? "" : employeeCode.trim();
        boolean duplicated = excludeId == null
                ? employeeProfileRepository.existsByEmployeeCodeIgnoreCase(normalized)
                : employeeProfileRepository.existsByEmployeeCodeIgnoreCaseAndEmployeeIdNot(normalized, excludeId);
        if (duplicated) {
            throw new DuplicateResourceException("Mã cán bộ đã tồn tại: " + normalized);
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

        entity.setPortraitPhoto("/api/employees/" + id + "/portrait");
        EmployeeProfile saved = employeeProfileRepository.save(entity);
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

