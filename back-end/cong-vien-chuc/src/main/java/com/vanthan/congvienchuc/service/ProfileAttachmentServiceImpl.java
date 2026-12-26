package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.AttachmentFileDTO;
import com.vanthan.congvienchuc.dto.response.ProfileAttachmentDTO;
import com.vanthan.congvienchuc.entity.ProfileAttachment;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.ProfileAttachmentRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProfileAttachmentServiceImpl implements ProfileAttachmentService {

    private static final String SECTION = "Hồ sơ số hóa";
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "pdf", "doc", "docx", "jpg", "jpeg", "png", "webp"
    );

    private final ProfileAttachmentRepository profileAttachmentRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UserRepository userRepository;
    private final EmployeeAccess employeeAccess;
    private final ProfileEditTracker profileEditTracker;

    @Value("${app.upload.dir:uploads/attachments}")
    private String uploadDir;

    private Path uploadPath;

    @PostConstruct
    public void init() {
        this.uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadPath);
        } catch (IOException e) {
            throw new IllegalStateException("Không thể khởi tạo thư mục lưu trữ file: " + uploadPath, e);
        }
    }

    @Override
    public List<ProfileAttachmentDTO> getByEmployeeId(Integer employeeId) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem hồ sơ số hóa của cán bộ này");
        }

        List<ProfileAttachment> attachments = profileAttachmentRepository
                .findByEmployeeIdAndIsDeletedFalseOrderByAttachmentIdDesc(employeeId);

        Set<Integer> userIds = attachments.stream()
                .map(ProfileAttachment::getUploadedBy)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Integer, User> userMap = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getUserId, Function.identity()));

        return attachments.stream()
                .map(entity -> toDto(entity, userMap.get(entity.getUploadedBy())))
                .toList();
    }

    @Override
    @Transactional
    public ProfileAttachmentDTO upload(Integer employeeId, MultipartFile file, String category, String description) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canUpdate(employeeId)) {
            throw new ForbiddenException("Bạn chỉ được tải hồ sơ số hóa cho chính mình");
        }

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn tệp tin cần tải lên");
        }

        String originalFilename = StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(), "file"));
        String extension = getFileExtension(originalFilename).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException("Định dạng tệp không được hỗ trợ. Chỉ chấp nhận PDF, Word, JPG, PNG, WEBP.");
        }

        String storedFileName = UUID.randomUUID() + (extension.isEmpty() ? "" : "." + extension);
        Path targetLocation = this.uploadPath.resolve(storedFileName);

        try {
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new IllegalStateException("Lỗi khi lưu trữ tệp tin trên máy chủ: " + originalFilename, e);
        }

        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer uploaderId = currentUser.getUser().getUserId();

        String resolvedCategory = (category != null && !category.isBlank()) ? category.trim() : "Khác";

        ProfileAttachment entity = ProfileAttachment.builder()
                .employeeId(employeeId)
                .fileName(storedFileName)
                .originalFileName(originalFilename)
                .fileUrl("") // Sẽ cập nhật sau khi có ID
                .fileType(file.getContentType())
                .fileSize(file.getSize())
                .description(resolvedCategory)
                .uploadedBy(uploaderId)
                .isDeleted(false)
                .build();

        ProfileAttachment saved = profileAttachmentRepository.save(entity);
        saved.setFileUrl("/api/attachments/" + saved.getAttachmentId() + "/download");
        profileAttachmentRepository.save(saved);
        profileEditTracker.sectionChanged(employeeId, SECTION, null, describe(saved));

        return toDto(saved, currentUser.getUser());
    }

    @Override
    public AttachmentFileDTO loadFile(Long attachmentId) {
        ProfileAttachment attachment = getEntity(attachmentId);

        if (!employeeAccess.canView(attachment.getEmployeeId())) {
            throw new ForbiddenException("Bạn không có quyền truy cập tệp tin này");
        }

        try {
            Path filePath = this.uploadPath.resolve(attachment.getFileName()).normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                String fileName = attachment.getOriginalFileName() != null
                        ? attachment.getOriginalFileName() : attachment.getFileName();
                return new AttachmentFileDTO(resource, fileName, attachment.getFileType());
            } else {
                throw new ResourceNotFoundException("Không tìm thấy tệp tin trên hệ thống lưu trữ");
            }
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Đường dẫn tệp tin không hợp lệ: " + attachment.getFileName());
        }
    }

    private String describe(ProfileAttachment attachment) {
        return AuditText.of(null, "", attachment.getOriginalFileName(), "loại", attachment.getDescription());
    }

    private ProfileAttachment getEntity(Long attachmentId) {
        return profileAttachmentRepository.findByAttachmentIdAndIsDeletedFalse(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hồ sơ số hóa với ID: " + attachmentId));
    }

    @Override
    @Transactional
    public void delete(Long attachmentId) {
        ProfileAttachment attachment = getEntity(attachmentId);

        if (!employeeAccess.canUpdate(attachment.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được xóa hồ sơ số hóa của chính mình");
        }

        attachment.setDeleted(true);
        profileAttachmentRepository.save(attachment);
        profileEditTracker.sectionChanged(attachment.getEmployeeId(), SECTION, describe(attachment), null);
    }

    private void ensureEmployeeExists(Integer employeeId) {
        if (employeeId == null || !employeeProfileRepository.existsById(employeeId)) {
            throw new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + employeeId);
        }
    }

    private String getFileExtension(String filename) {
        int dotIndex = filename.lastIndexOf('.');
        return (dotIndex > 0 && dotIndex < filename.length() - 1) ? filename.substring(dotIndex + 1) : "";
    }

    private ProfileAttachmentDTO toDto(ProfileAttachment entity, User uploader) {
        String uploaderName = (uploader != null) ? uploader.getFullName() : null;
        return ProfileAttachmentDTO.builder()
                .attachmentId(entity.getAttachmentId())
                .employeeId(entity.getEmployeeId())
                .fileName(entity.getFileName())
                .originalFileName(entity.getOriginalFileName())
                .fileUrl(entity.getFileUrl())
                .fileType(entity.getFileType())
                .fileSize(entity.getFileSize())
                .category(entity.getDescription())
                .description(entity.getDescription())
                .uploadedBy(entity.getUploadedBy())
                .uploaderName(uploaderName)
                .uploadedAt(entity.getUploadedAt())
                .build();
    }
}
