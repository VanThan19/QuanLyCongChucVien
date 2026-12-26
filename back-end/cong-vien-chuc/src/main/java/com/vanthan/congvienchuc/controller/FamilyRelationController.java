package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.FamilyRelationDTO;
import com.vanthan.congvienchuc.dto.request.FamilyRelationRequest;
import com.vanthan.congvienchuc.service.FamilyRelationService;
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
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequiredArgsConstructor
@Validated
@Tag(name = "Quan hệ gia đình", description = "Quản lý thông tin quan hệ gia đình của cán bộ")
public class FamilyRelationController {

    private final FamilyRelationService familyRelationService;

    @GetMapping("/api/employees/{employeeId}/family-relations")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy danh sách quan hệ gia đình của cán bộ")
    public ResponseEntity<List<FamilyRelationDTO>> getByEmployeeId(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId) {
        return ResponseEntity.ok(familyRelationService.getByEmployeeId(employeeId));
    }

    @PostMapping("/api/employees/{employeeId}/family-relations")
    @PreAuthorize("@employeeAccess.canUpdate(#employeeId)")
    @Operation(summary = "Thêm mới quan hệ gia đình cho cán bộ")
    public ResponseEntity<FamilyRelationDTO> create(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId,
            @Valid @RequestBody FamilyRelationRequest request) {
        FamilyRelationDTO created = familyRelationService.create(employeeId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getRelationId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/api/family-relations/{id}")
    @Operation(summary = "Cập nhật quan hệ gia đình theo ID")
    public ResponseEntity<FamilyRelationDTO> update(
            @PathVariable @Positive(message = "ID quan hệ gia đình phải lớn hơn 0") Integer id,
            @Valid @RequestBody FamilyRelationRequest request) {
        return ResponseEntity.ok(familyRelationService.update(id, request));
    }

    @DeleteMapping("/api/family-relations/{id}")
    @Operation(summary = "Xóa quan hệ gia đình theo ID")
    public ResponseEntity<Void> delete(
            @PathVariable @Positive(message = "ID quan hệ gia đình phải lớn hơn 0") Integer id) {
        familyRelationService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

