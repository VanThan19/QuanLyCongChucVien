package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.AuditLogDTO;
import com.vanthan.congvienchuc.service.AuditLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/audit-logs")
@RequiredArgsConstructor
@Tag(name = "Nhật ký Lưu vết Thay đổi (Audit Trail)", description = "Lưu vết lịch sử chỉnh sửa hồ sơ, không ghi đè, đảm bảo tính pháp lý và toàn vẹn của hồ sơ cán bộ")
public class AuditLogController {

    private final AuditLogService auditLogService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Lấy toàn bộ nhật ký thay đổi hệ thống (phân trang)")
    public ResponseEntity<Page<AuditLogDTO>> getAllAuditLogs(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(auditLogService.getAllAuditLogs(pageable));
    }

    @GetMapping("/entity/{entityName}/{entityId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER', 'EMPLOYEE')")
    @Operation(summary = "Lấy lịch sử thay đổi của một thực thể (ví dụ: EmployeeProfile ID 1012)")
    public ResponseEntity<List<AuditLogDTO>> getEntityHistory(
            @PathVariable String entityName,
            @PathVariable String entityId) {
        return ResponseEntity.ok(auditLogService.getHistoryByEntity(entityName, entityId));
    }
}
