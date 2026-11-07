package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.ProfileAttachmentDTO;
import com.vanthan.congvienchuc.entity.ProfileAttachment;
import com.vanthan.congvienchuc.service.ProfileAttachmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Positive;
import java.io.UnsupportedEncodingException;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequiredArgsConstructor
@Validated
@Tag(name = "Hồ sơ số hóa", description = "Quản lý tệp đính kèm, tài liệu số hóa của cán bộ")
public class ProfileAttachmentController {

    private final ProfileAttachmentService profileAttachmentService;

    @GetMapping("/api/employees/{employeeId}/attachments")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy danh sách hồ sơ số hóa của cán bộ")
    public ResponseEntity<List<ProfileAttachmentDTO>> getByEmployeeId(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId) {
        return ResponseEntity.ok(profileAttachmentService.getByEmployeeId(employeeId));
    }

    @PostMapping(value = "/api/employees/{employeeId}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("@employeeAccess.canUpdate(#employeeId)")
    @Operation(summary = "Tải lên hồ sơ số hóa cho cán bộ")
    public ResponseEntity<ProfileAttachmentDTO> upload(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "description", required = false) String description) {
        ProfileAttachmentDTO created = profileAttachmentService.upload(employeeId, file, category, description);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getAttachmentId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/api/attachments/{id}/download")
    @Operation(summary = "Tải xuống tệp tin đính kèm")
    public ResponseEntity<Resource> download(
            @PathVariable @Positive(message = "ID tệp tin phải lớn hơn 0") Long id) {
        ProfileAttachment entity = profileAttachmentService.getEntity(id);
        Resource resource = profileAttachmentService.loadFileAsResource(id);

        String encodedFilename = URLEncoder.encode(
                entity.getOriginalFileName() != null ? entity.getOriginalFileName() : entity.getFileName(),
                StandardCharsets.UTF_8
        ).replace("+", "%20");

        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        if (entity.getFileType() != null) {
            try {
                mediaType = MediaType.parseMediaType(entity.getFileType());
            } catch (Exception ignored) {
            }
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encodedFilename)
                .body(resource);
    }

    @GetMapping("/api/attachments/{id}/view")
    @Operation(summary = "Xem tệp tin đính kèm trực tiếp trên trình duyệt")
    public ResponseEntity<Resource> view(
            @PathVariable @Positive(message = "ID tệp tin phải lớn hơn 0") Long id) {
        ProfileAttachment entity = profileAttachmentService.getEntity(id);
        Resource resource = profileAttachmentService.loadFileAsResource(id);

        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        if (entity.getFileType() != null) {
            try {
                mediaType = MediaType.parseMediaType(entity.getFileType());
            } catch (Exception ignored) {
            }
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(resource);
    }

    @DeleteMapping("/api/attachments/{id}")
    @Operation(summary = "Xóa hồ sơ số hóa theo ID")
    public ResponseEntity<Void> delete(
            @PathVariable @Positive(message = "ID tệp tin phải lớn hơn 0") Long id) {
        profileAttachmentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
