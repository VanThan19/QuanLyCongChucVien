package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.request.CreateProfileUpdateRequest;
import com.vanthan.congvienchuc.dto.response.ProfileUpdateRequestDTO;
import com.vanthan.congvienchuc.dto.request.ReviewProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.RequestStatus;
import com.vanthan.congvienchuc.service.ProfileUpdateRequestService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.net.URI;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequiredArgsConstructor
@Validated
@Tag(name = "Bổ sung lý lịch", description = "Quản lý yêu cầu đề nghị bổ sung, cập nhật lý lịch viên chức")
public class ProfileUpdateRequestController {

    private final ProfileUpdateRequestService profileUpdateRequestService;

    @GetMapping("/api/employees/{employeeId}/profile-update-requests")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy danh sách yêu cầu bổ sung lý lịch của cán bộ")
    public ResponseEntity<List<ProfileUpdateRequestDTO>> getByEmployeeId(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId) {
        return ResponseEntity.ok(profileUpdateRequestService.getByEmployeeId(employeeId));
    }

    @PostMapping("/api/employees/{employeeId}/profile-update-requests")
    @PreAuthorize("@employeeAccess.canRequestUpdate(#employeeId)")
    @Operation(summary = "Tạo yêu cầu bổ sung lý lịch viên chức")
    public ResponseEntity<ProfileUpdateRequestDTO> create(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId,
            @Valid @RequestBody CreateProfileUpdateRequest request) {
        ProfileUpdateRequestDTO created = profileUpdateRequestService.create(employeeId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getRequestId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/api/profile-update-requests")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER')")
    @Operation(summary = "Danh sách toàn bộ yêu cầu bổ sung lý lịch (dành cho nhân sự và trưởng đơn vị)")
    public ResponseEntity<List<ProfileUpdateRequestDTO>> getAll(
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(required = false) @Positive(message = "Mã đơn vị phải lớn hơn 0") Integer unitId) {
        return ResponseEntity.ok(profileUpdateRequestService.getAll(status, unitId));
    }

    @GetMapping("/api/profile-update-requests/{id}")
    @Operation(summary = "Chi tiết một yêu cầu bổ sung lý lịch theo ID")
    public ResponseEntity<ProfileUpdateRequestDTO> getById(
            @PathVariable @Positive(message = "ID yêu cầu phải lớn hơn 0") Long id) {
        return ResponseEntity.ok(profileUpdateRequestService.getById(id));
    }

    @PutMapping("/api/profile-update-requests/{id}/review")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER')")
    @Operation(summary = "Phê duyệt hoặc từ chối yêu cầu bổ sung lý lịch (dành cho nhân sự và trưởng đơn vị)")
    public ResponseEntity<ProfileUpdateRequestDTO> review(
            @PathVariable @Positive(message = "ID yêu cầu phải lớn hơn 0") Long id,
            @Valid @RequestBody ReviewProfileUpdateRequest request) {
        return ResponseEntity.ok(profileUpdateRequestService.review(id, request));
    }

    @PutMapping("/api/profile-update-requests/{id}/cancel")
    @Operation(summary = "Hủy yêu cầu bổ sung lý lịch đang chờ duyệt")
    public ResponseEntity<ProfileUpdateRequestDTO> cancel(
            @PathVariable @Positive(message = "ID yêu cầu phải lớn hơn 0") Long id) {
        return ResponseEntity.ok(profileUpdateRequestService.cancel(id));
    }
}
