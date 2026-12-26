package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.StaffRecordDTO;
import com.vanthan.congvienchuc.service.StaffRecordService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@Validated
@Tag(name = "Lý lịch viên chức", description = "Xem và xuất hồ sơ lý lịch viên chức tổng hợp (Mẫu 2C-BNV/2008)")
public class StaffRecordController {

    private final StaffRecordService staffRecordService;

    @GetMapping("/api/employees/{employeeId}/staff-record")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy toàn bộ thông tin lý lịch viên chức (Mẫu 2C-BNV/2008)")
    public ResponseEntity<StaffRecordDTO> getStaffRecord(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId) {
        return ResponseEntity.ok(staffRecordService.getStaffRecord(employeeId));
    }
}
