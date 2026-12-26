package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.PositionHistoryDTO;
import com.vanthan.congvienchuc.dto.request.PositionHistoryRequest;
import com.vanthan.congvienchuc.service.PositionHistoryService;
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
@Tag(name = "Lịch sử chức vụ", description = "Quản lý thông tin lịch sử chức vụ, chức danh, đơn vị công tác của cán bộ")
public class PositionHistoryController {

    private final PositionHistoryService positionHistoryService;

    @GetMapping("/api/employees/{employeeId}/position-histories")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy danh sách lịch sử chức vụ của cán bộ")
    public ResponseEntity<List<PositionHistoryDTO>> getByEmployeeId(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId) {
        return ResponseEntity.ok(positionHistoryService.getByEmployeeId(employeeId));
    }

    @PostMapping("/api/employees/{employeeId}/position-histories")
    @PreAuthorize("@employeeAccess.canUpdate(#employeeId)")
    @Operation(summary = "Thêm mới lịch sử chức vụ cho cán bộ")
    public ResponseEntity<PositionHistoryDTO> create(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId,
            @Valid @RequestBody PositionHistoryRequest request) {
        PositionHistoryDTO created = positionHistoryService.create(employeeId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getPositionHistoryId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/api/position-histories/{id}")
    @Operation(summary = "Cập nhật lịch sử chức vụ theo ID")
    public ResponseEntity<PositionHistoryDTO> update(
            @PathVariable @Positive(message = "ID lịch sử chức vụ phải lớn hơn 0") Integer id,
            @Valid @RequestBody PositionHistoryRequest request) {
        return ResponseEntity.ok(positionHistoryService.update(id, request));
    }

    @DeleteMapping("/api/position-histories/{id}")
    @Operation(summary = "Xóa lịch sử chức vụ theo ID")
    public ResponseEntity<Void> delete(
            @PathVariable @Positive(message = "ID lịch sử chức vụ phải lớn hơn 0") Integer id) {
        positionHistoryService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
