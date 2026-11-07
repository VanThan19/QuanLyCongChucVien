package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.BatchSaveEvaluationsRequest;
import com.vanthan.congvienchuc.dto.EvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.dto.StaffEvaluationDTO;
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

    @GetMapping
    @PreAuthorize("hasAnyRole('UNIT_MANAGER', 'HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Lấy danh sách đánh giá thi đua của cán bộ trong đơn vị theo năm")
    public ResponseEntity<List<StaffEvaluationDTO>> getUnitEvaluations(
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(staffEvaluationService.getUnitEvaluations(year));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('UNIT_MANAGER', 'HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Lấy bảng tổng hợp và tỷ lệ % hoàn thành xuất sắc nhiệm vụ (kiểm tra giới hạn 20%)")
    public ResponseEntity<EvaluationSummaryDTO> getEvaluationSummary(
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(staffEvaluationService.getEvaluationSummary(year));
    }

    @PostMapping("/single")
    @PreAuthorize("hasAnyRole('UNIT_MANAGER', 'HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Cập nhật đánh giá cho một cán bộ")
    public ResponseEntity<StaffEvaluationDTO> saveSingleEvaluation(
            @Valid @RequestBody SaveStaffEvaluationRequest request) {
        return ResponseEntity.ok(staffEvaluationService.saveSingleEvaluation(request));
    }

    @PostMapping("/batch")
    @PreAuthorize("hasAnyRole('UNIT_MANAGER', 'HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Lưu hàng loạt bảng đánh giá thi đua của đơn vị")
    public ResponseEntity<List<StaffEvaluationDTO>> batchSaveEvaluations(
            @Valid @RequestBody BatchSaveEvaluationsRequest request) {
        return ResponseEntity.ok(staffEvaluationService.batchSaveEvaluations(request));
    }

    @PostMapping("/submit")
    @PreAuthorize("hasAnyRole('UNIT_MANAGER', 'HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Gửi toàn bộ bảng đánh giá đơn vị lên Phòng TCCB (bắt buộc kiểm tra trần 20% xuất sắc)")
    public ResponseEntity<EvaluationSummaryDTO> submitUnitEvaluations(
            @RequestParam Integer year) {
        return ResponseEntity.ok(staffEvaluationService.submitUnitEvaluations(year));
    }
}
