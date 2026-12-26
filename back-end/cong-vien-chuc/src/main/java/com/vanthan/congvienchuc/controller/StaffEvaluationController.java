package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.request.BatchSaveEvaluationsRequest;
import com.vanthan.congvienchuc.dto.response.EvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.request.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.dto.response.StaffEvaluationDTO;
import com.vanthan.congvienchuc.service.StaffEvaluationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/unit-manager/evaluations")
@RequiredArgsConstructor
@Validated
@Tag(name = "Đánh giá & Thi đua đơn vị", description = "Quản lý đánh giá, xếp loại cán bộ viên chức theo Nghị định 90/2020/NĐ-CP")
public class StaffEvaluationController {

    private final StaffEvaluationService staffEvaluationService;

    @GetMapping("/employee/{employeeId}")
    @PreAuthorize("hasAnyRole('EMPLOYEE', 'UNIT_MANAGER', 'HR_MANAGER', 'BOARD')")
    @Operation(summary = "Lấy lịch sử đánh giá thi đua NĐ 90/2020 qua các năm của một cán bộ")
    public ResponseEntity<List<StaffEvaluationDTO>> getEmployeeEvaluations(
            @PathVariable Integer employeeId) {
        return ResponseEntity.ok(staffEvaluationService.getEmployeeEvaluations(employeeId));
    }

    @GetMapping
    @PreAuthorize("hasRole('UNIT_MANAGER')")
    @Operation(summary = "Lấy danh sách đánh giá thi đua của cán bộ trong đơn vị theo năm")
    public ResponseEntity<List<StaffEvaluationDTO>> getUnitEvaluations(
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(staffEvaluationService.getUnitEvaluations(year));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('UNIT_MANAGER')")
    @Operation(summary = "Lấy bảng tổng hợp và tỷ lệ % hoàn thành xuất sắc nhiệm vụ (kiểm tra giới hạn 20%)")
    public ResponseEntity<EvaluationSummaryDTO> getEvaluationSummary(
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(staffEvaluationService.getEvaluationSummary(year));
    }

    @PostMapping("/single")
    @PreAuthorize("hasRole('UNIT_MANAGER')")
    @Operation(summary = "Cập nhật đánh giá cho một cán bộ")
    public ResponseEntity<StaffEvaluationDTO> saveSingleEvaluation(
            @Valid @RequestBody SaveStaffEvaluationRequest request) {
        return ResponseEntity.ok(staffEvaluationService.saveSingleEvaluation(request));
    }

    @PostMapping("/batch")
    @PreAuthorize("hasRole('UNIT_MANAGER')")
    @Operation(summary = "Lưu hàng loạt bảng đánh giá thi đua của đơn vị")
    public ResponseEntity<List<StaffEvaluationDTO>> batchSaveEvaluations(
            @Valid @RequestBody BatchSaveEvaluationsRequest request) {
        return ResponseEntity.ok(staffEvaluationService.batchSaveEvaluations(request));
    }

    @PostMapping("/submit")
    @PreAuthorize("hasRole('UNIT_MANAGER')")
    @Operation(summary = "Gửi toàn bộ bảng đánh giá đơn vị lên Phòng TCCB (bắt buộc kiểm tra trần 20% xuất sắc)")
    public ResponseEntity<EvaluationSummaryDTO> submitUnitEvaluations(
            @RequestParam Integer year) {
        return ResponseEntity.ok(staffEvaluationService.submitUnitEvaluations(year));
    }

    @PostMapping("/withdraw")
    @PreAuthorize("hasRole('UNIT_MANAGER')")
    @Operation(summary = "Rút lại bảng đánh giá đang chờ TCCB duyệt về trạng thái Dự thảo (chỉ áp dụng khi chưa được phê duyệt)")
    public ResponseEntity<EvaluationSummaryDTO> withdrawUnitEvaluations(
            @RequestParam Integer year) {
        return ResponseEntity.ok(staffEvaluationService.withdrawUnitEvaluations(year));
    }
}
