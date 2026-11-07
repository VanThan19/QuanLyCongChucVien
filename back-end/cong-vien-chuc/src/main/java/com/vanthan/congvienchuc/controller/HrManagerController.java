package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.AllUnitsEvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.HrDashboardStatsDTO;
import com.vanthan.congvienchuc.dto.TransferEmployeeRequest;
import com.vanthan.congvienchuc.service.HrManagerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/hr-manager")
@RequiredArgsConstructor
@Validated
@Tag(name = "Trưởng phòng TCCB", description = "Quản lý nhân sự cấp trường, tổng hợp thi đua 10 đơn vị, điều chuyển cán bộ")
public class HrManagerController {

    private final HrManagerService hrManagerService;

    @GetMapping("/dashboard-stats")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Lấy dữ liệu KPI vĩ mô toàn trường và cơ cấu 10 đơn vị")
    public ResponseEntity<HrDashboardStatsDTO> getDashboardStats() {
        return ResponseEntity.ok(hrManagerService.getDashboardStats());
    }

    @GetMapping("/evaluations/all-units")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Lấy bảng tổng hợp kết quả thi đua (NĐ 90) của tất cả 10 đơn vị cấp trường")
    public ResponseEntity<AllUnitsEvaluationSummaryDTO> getAllUnitsEvaluations(
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(hrManagerService.getAllUnitsEvaluationSummary(year));
    }

    @PostMapping("/evaluations/approve-unit")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Trưởng phòng TCCB phê duyệt kết quả thi đua của 1 đơn vị")
    public ResponseEntity<String> approveUnitEvaluation(
            @RequestParam Integer unitId,
            @RequestParam(required = false) Integer year) {
        hrManagerService.approveUnitEvaluation(unitId, year);
        return ResponseEntity.ok("Đã phê duyệt kết quả thi đua Cấp Trường cho đơn vị thành công");
    }

    @PostMapping("/evaluations/approve-all")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Phê duyệt đồng loạt tất cả các đơn vị hợp lệ (không vi phạm trần 20%)")
    public ResponseEntity<String> approveAllUnitsEvaluation(
            @RequestParam(required = false) Integer year) {
        hrManagerService.approveAllUnitsEvaluation(year);
        return ResponseEntity.ok("Đã phê duyệt Cấp Trường cho tất cả các đơn vị hợp lệ");
    }

    @PostMapping("/employees/transfer")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Điều chuyển cán bộ sang đơn vị công tác mới")
    public ResponseEntity<String> transferEmployee(
            @Valid @RequestBody TransferEmployeeRequest request) {
        hrManagerService.transferEmployee(request);
        return ResponseEntity.ok("Đã hoàn tất điều chuyển cán bộ sang đơn vị mới và ghi nhận quá trình công tác");
    }

    @GetMapping("/employees/retiring-soon")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Lấy danh sách cán bộ cận tuổi nghỉ hưu (còn <= 3 năm) toàn trường để quy hoạch kế thừa")
    public ResponseEntity<java.util.List<com.vanthan.congvienchuc.dto.RetiringSoonEmployeeDTO>> getRetiringSoonEmployees() {
        return ResponseEntity.ok(hrManagerService.getRetiringSoonEmployees());
    }
}

