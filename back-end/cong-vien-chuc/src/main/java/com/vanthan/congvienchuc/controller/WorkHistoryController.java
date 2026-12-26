package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.WorkHistoryDTO;
import com.vanthan.congvienchuc.dto.request.WorkHistoryRequest;
import com.vanthan.congvienchuc.service.WorkHistoryService;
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
@Tag(name = "Quá trình công tác", description = "Quản lý thông tin quá trình công tác của cán bộ")
public class WorkHistoryController {

    private final WorkHistoryService workHistoryService;

    @GetMapping("/api/employees/{employeeId}/work-histories")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy danh sách quá trình công tác của cán bộ")
    public ResponseEntity<List<WorkHistoryDTO>> getByEmployeeId(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId) {
        return ResponseEntity.ok(workHistoryService.getByEmployeeId(employeeId));
    }

    @PostMapping("/api/employees/{employeeId}/work-histories")
    @PreAuthorize("@employeeAccess.canUpdate(#employeeId)")
    @Operation(summary = "Thêm mới quá trình công tác cho cán bộ")
    public ResponseEntity<WorkHistoryDTO> create(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId,
            @Valid @RequestBody WorkHistoryRequest request) {
        WorkHistoryDTO created = workHistoryService.create(employeeId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getWorkId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/api/work-histories/{id}")
    @Operation(summary = "Cập nhật quá trình công tác theo ID")
    public ResponseEntity<WorkHistoryDTO> update(
            @PathVariable @Positive(message = "ID quá trình công tác phải lớn hơn 0") Integer id,
            @Valid @RequestBody WorkHistoryRequest request) {
        return ResponseEntity.ok(workHistoryService.update(id, request));
    }

    @DeleteMapping("/api/work-histories/{id}")
    @Operation(summary = "Xóa quá trình công tác theo ID")
    public ResponseEntity<Void> delete(
            @PathVariable @Positive(message = "ID quá trình công tác phải lớn hơn 0") Integer id) {
        workHistoryService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
