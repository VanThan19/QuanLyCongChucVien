package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.ForeignLanguageDTO;
import com.vanthan.congvienchuc.dto.request.ForeignLanguageRequest;
import com.vanthan.congvienchuc.service.ForeignLanguageService;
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
@Tag(name = "Ngoại ngữ", description = "Quản lý thông tin chứng chỉ, trình độ ngoại ngữ của cán bộ")
public class ForeignLanguageController {

    private final ForeignLanguageService foreignLanguageService;

    @GetMapping("/api/employees/{employeeId}/foreign-languages")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy danh sách chứng chỉ ngoại ngữ của cán bộ")
    public ResponseEntity<List<ForeignLanguageDTO>> getByEmployeeId(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId) {
        return ResponseEntity.ok(foreignLanguageService.getByEmployeeId(employeeId));
    }

    @PostMapping("/api/employees/{employeeId}/foreign-languages")
    @PreAuthorize("@employeeAccess.canUpdate(#employeeId)")
    @Operation(summary = "Thêm mới chứng chỉ ngoại ngữ cho cán bộ")
    public ResponseEntity<ForeignLanguageDTO> create(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId,
            @Valid @RequestBody ForeignLanguageRequest request) {
        ForeignLanguageDTO created = foreignLanguageService.create(employeeId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getLanguageId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/api/foreign-languages/{id}")
    @Operation(summary = "Cập nhật chứng chỉ ngoại ngữ theo ID")
    public ResponseEntity<ForeignLanguageDTO> update(
            @PathVariable @Positive(message = "ID chứng chỉ ngoại ngữ phải lớn hơn 0") Integer id,
            @Valid @RequestBody ForeignLanguageRequest request) {
        return ResponseEntity.ok(foreignLanguageService.update(id, request));
    }

    @DeleteMapping("/api/foreign-languages/{id}")
    @Operation(summary = "Xóa chứng chỉ ngoại ngữ theo ID")
    public ResponseEntity<Void> delete(
            @PathVariable @Positive(message = "ID chứng chỉ ngoại ngữ phải lớn hơn 0") Integer id) {
        foreignLanguageService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
