package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.EmployeeProfileDTO;
import com.vanthan.congvienchuc.dto.request.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.service.EmployeeProfileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.net.URI;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import com.vanthan.congvienchuc.dto.response.BulkActionResponse;
import com.vanthan.congvienchuc.dto.request.BulkLockProfileEditRequest;
import com.vanthan.congvienchuc.dto.request.BulkUnlockProfileEditRequest;
import com.vanthan.congvienchuc.dto.request.UnlockProfileEditRequest;


@RestController
@RequestMapping("/api/employees")
@RequiredArgsConstructor
@Validated
@Tag(name = "Hồ sơ cán bộ", description = "Quản lý sơ yếu lý lịch cán bộ, công chức, viên chức")
public class EmployeeProfileController {

    private final EmployeeProfileService employeeProfileService;

    @GetMapping
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'UNIT_MANAGER', 'HR_OFFICER', 'BOARD')")
    @Operation(summary = "Danh sách hồ sơ, có lọc và phân trang")
    public ResponseEntity<Page<EmployeeProfileDTO>> getAll(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) @Positive(message = "Mã đơn vị phải lớn hơn 0") Integer unitId,
            @RequestParam(required = false) ProfileStatus profileStatus,
            @PageableDefault(size = 20, sort = "employeeId", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(employeeProfileService.getAll(keyword, unitId, profileStatus, pageable));
    }

    @GetMapping("/{id}")
    @PreAuthorize("@employeeAccess.canView(#id)")
    @Operation(summary = "Chi tiết một hồ sơ")
    public ResponseEntity<EmployeeProfileDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(employeeProfileService.getById(id));
    }

    @PostMapping
    @PreAuthorize("@employeeAccess.canCreate(#request)")
    @Operation(summary = "Tạo hồ sơ mới")
    public ResponseEntity<EmployeeProfileDTO> create(@Valid @RequestBody EmployeeProfileRequest request) {
        EmployeeProfileDTO created = employeeProfileService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getEmployeeId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("@employeeAccess.canUpdate(#id)")
    @Operation(summary = "Cập nhật toàn bộ thông tin hồ sơ")
    public ResponseEntity<EmployeeProfileDTO> update(
            @PathVariable Integer id,
            @Valid @RequestBody EmployeeProfileRequest request) {
        return ResponseEntity.ok(employeeProfileService.update(id, request));
    }

    @PutMapping("/restore")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Khôi phục hồ sơ đã xóa theo mã cán bộ, đưa về bản nháp")
    public ResponseEntity<EmployeeProfileDTO> restore(@RequestParam String employeeCode) {
        return ResponseEntity.ok(employeeProfileService.restore(employeeCode));
    }

    @PutMapping("/{id}/unlock-edit")
    @PreAuthorize("@employeeAccess.canManageEditWindow(#id)")
    @Operation(summary = "Mở quyền chỉnh sửa hồ sơ có thời hạn")
    public ResponseEntity<EmployeeProfileDTO> unlockProfileEdit(
            @PathVariable Integer id,
            @RequestBody(required = false) UnlockProfileEditRequest request) {
        return ResponseEntity.ok(employeeProfileService.unlockProfileEdit(id, request));
    }

    @PutMapping("/{id}/lock-edit")
    @PreAuthorize("@employeeAccess.canManageEditWindow(#id)")
    @Operation(summary = "Khóa quyền chỉnh sửa hồ sơ ngay lập tức")
    public ResponseEntity<EmployeeProfileDTO> lockProfileEdit(@PathVariable Integer id) {
        return ResponseEntity.ok(employeeProfileService.lockProfileEdit(id));
    }

    @PutMapping("/bulk-unlock-edit")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER')")
    @Operation(summary = "Mở quyền chỉnh sửa hồ sơ hàng loạt (theo danh sách hoặc theo đơn vị)")
    public ResponseEntity<BulkActionResponse> bulkUnlockProfileEdit(
            @RequestBody BulkUnlockProfileEditRequest request) {
        return ResponseEntity.ok(employeeProfileService.bulkUnlockProfileEdit(request));
    }

    @PutMapping("/bulk-lock-edit")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER')")
    @Operation(summary = "Khóa quyền chỉnh sửa hồ sơ hàng loạt (theo danh sách hoặc theo đơn vị)")
    public ResponseEntity<BulkActionResponse> bulkLockProfileEdit(
            @RequestBody BulkLockProfileEditRequest request) {
        return ResponseEntity.ok(employeeProfileService.bulkLockProfileEdit(request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@employeeAccess.canDelete(#id)")
    @Operation(summary = "Xóa mềm hồ sơ")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        employeeProfileService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/{id}/portrait", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("@employeeAccess.canUpdate(#id)")
    @Operation(summary = "Tải lên ảnh chân dung 4x6 cho cán bộ")
    public ResponseEntity<EmployeeProfileDTO> uploadPortrait(
            @PathVariable Integer id,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(employeeProfileService.uploadPortrait(id, file));
    }

    @GetMapping("/{id}/portrait")
    @PreAuthorize("@employeeAccess.canView(#id)")
    @Operation(summary = "Xem / hiển thị ảnh chân dung 4x6 của cán bộ")
    public ResponseEntity<Resource> getPortrait(@PathVariable Integer id) {
        Resource resource = employeeProfileService.loadPortraitAsResource(id);
        MediaType mediaType = MediaType.IMAGE_JPEG;
        String filename = resource.getFilename();
        if (filename != null) {
            String lower = filename.toLowerCase();
            if (lower.endsWith(".png")) {
                mediaType = MediaType.IMAGE_PNG;
            } else if (lower.endsWith(".webp")) {
                mediaType = MediaType.parseMediaType("image/webp");
            }
        }
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(resource);
    }

    @DeleteMapping("/{id}/portrait")
    @PreAuthorize("@employeeAccess.canUpdate(#id)")
    @Operation(summary = "Xóa ảnh chân dung 4x6 của cán bộ")
    public ResponseEntity<EmployeeProfileDTO> deletePortrait(@PathVariable Integer id) {
        return ResponseEntity.ok(employeeProfileService.deletePortrait(id));
    }

    @PutMapping("/{id}/submit")
    @PreAuthorize("@employeeAccess.canUpdate(#id)")
    @Operation(summary = "Nộp hồ sơ cán bộ để thẩm tra (chuyển DRAFT -> PENDING)")
    public ResponseEntity<EmployeeProfileDTO> submitProfile(@PathVariable Integer id) {
        return ResponseEntity.ok(employeeProfileService.submitProfile(id));
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Phê duyệt hồ sơ chính thức (chuyển PENDING -> APPROVED)")
    public ResponseEntity<EmployeeProfileDTO> approveProfile(@PathVariable Integer id) {
        return ResponseEntity.ok(employeeProfileService.approveProfile(id));
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Từ chối hồ sơ thẩm tra (chuyển PENDING -> REJECTED)")
    public ResponseEntity<EmployeeProfileDTO> rejectProfile(
            @PathVariable Integer id,
            @RequestParam(required = false) String reason) {
        return ResponseEntity.ok(employeeProfileService.rejectProfile(id, reason));
    }
}

