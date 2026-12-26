package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.AllUnitsEvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.response.HrDashboardStatsDTO;
import com.vanthan.congvienchuc.dto.request.HrEvaluationNoteRequest;
import com.vanthan.congvienchuc.dto.response.HrUnitEvaluationDetailDTO;
import com.vanthan.congvienchuc.dto.request.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.dto.request.TransferEmployeeRequest;
import com.vanthan.congvienchuc.service.HrManagerService;
import com.vanthan.congvienchuc.service.StaffEvaluationService;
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
import com.vanthan.congvienchuc.dto.response.RetiringSoonEmployeeDTO;
import com.vanthan.congvienchuc.dto.request.SeparateEmployeeRequest;
import com.vanthan.congvienchuc.dto.response.SeparatedEmployeeDTO;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/hr-manager")
@RequiredArgsConstructor
@Validated
@Tag(name = "Trưởng phòng TCCB", description = "Quản lý nhân sự cấp cơ quan, tổng hợp thi đua 10 đơn vị, điều chuyển cán bộ")
public class HrManagerController {

    private final HrManagerService hrManagerService;
    private final StaffEvaluationService staffEvaluationService;

    @GetMapping("/dashboard-stats")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'BOARD')")
    @Operation(summary = "Lấy dữ liệu KPI vĩ mô toàn cơ quan và cơ cấu 10 đơn vị")
    public ResponseEntity<HrDashboardStatsDTO> getDashboardStats() {
        return ResponseEntity.ok(hrManagerService.getDashboardStats());
    }

    @GetMapping("/evaluations/all-units")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'BOARD')")
    @Operation(summary = "Lấy bảng tổng hợp kết quả thi đua (NĐ 90) của tất cả 10 đơn vị cấp cơ quan")
    public ResponseEntity<AllUnitsEvaluationSummaryDTO> getAllUnitsEvaluations(
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(hrManagerService.getAllUnitsEvaluationSummary(year));
    }

    @PostMapping("/evaluations/approve-unit")
    @PreAuthorize("hasRole('HR_MANAGER')")
    @Operation(summary = "Trưởng phòng TCCB phê duyệt kết quả thi đua của 1 đơn vị")
    public ResponseEntity<String> approveUnitEvaluation(
            @RequestParam Integer unitId,
            @RequestParam(required = false) Integer year) {
        hrManagerService.approveUnitEvaluation(unitId, year);
        return ResponseEntity.ok("Đã phê duyệt kết quả thi đua Cấp Cơ Quan cho đơn vị thành công");
    }

    @PostMapping("/evaluations/approve-all")
    @PreAuthorize("hasRole('HR_MANAGER')")
    @Operation(summary = "Phê duyệt đồng loạt tất cả các đơn vị hợp lệ (không vi phạm trần 20%)")
    public ResponseEntity<Map<String, String>> approveAllUnitsEvaluation(
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(Map.of("message", hrManagerService.approveAllUnitsEvaluation(year)));
    }

    @GetMapping("/evaluations/unit-detail")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'BOARD')")
    @Operation(summary = "Xem chi tiết bảng đánh giá thi đua từng cán bộ của 1 đơn vị")
    public ResponseEntity<HrUnitEvaluationDetailDTO> getUnitEvaluationDetail(
            @RequestParam Integer unitId,
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(hrManagerService.getUnitEvaluationDetail(unitId, year));
    }

    @PostMapping("/evaluations/rate-leader")
    @PreAuthorize("hasRole('BOARD')")
    @Operation(summary = "Phòng TCCB xếp loại trưởng đơn vị trên bảng đánh giá đã gửi lên")
    public ResponseEntity<String> rateUnitLeader(@Valid @RequestBody SaveStaffEvaluationRequest request) {
        staffEvaluationService.rateUnitLeader(request);
        return ResponseEntity.ok("Đã lưu xếp loại của trưởng đơn vị");
    }

    @PostMapping("/evaluations/note")
    @PreAuthorize("hasRole('HR_MANAGER')")
    @Operation(summary = "Phòng TCCB thêm ghi chú / góp ý trên bảng đánh giá đang chờ duyệt của đơn vị")
    public ResponseEntity<String> addEvaluationNote(
            @RequestParam Integer unitId,
            @RequestParam(required = false) Integer year,
            @Valid @RequestBody HrEvaluationNoteRequest request) {
        hrManagerService.addEvaluationNote(unitId, year, request != null ? request.getNote() : null);
        return ResponseEntity.ok("Đã lưu ghi chú thẩm định của Phòng TCCB");
    }

    @PostMapping("/evaluations/reject-unit")
    @PreAuthorize("hasRole('HR_MANAGER')")
    @Operation(summary = "Phòng TCCB trả về bảng đánh giá của đơn vị kèm lý do & góp ý để đơn vị chỉnh sửa")
    public ResponseEntity<String> rejectUnitEvaluation(
            @RequestParam Integer unitId,
            @RequestParam(required = false) Integer year,
            @Valid @RequestBody HrEvaluationNoteRequest request) {
        hrManagerService.rejectUnitEvaluation(unitId, year, request != null ? request.getNote() : null);
        return ResponseEntity.ok("Đã trả về bảng đánh giá cho đơn vị chỉnh sửa");
    }

    @PostMapping("/employees/transfer")
    @PreAuthorize("hasRole('HR_MANAGER')")
    @Operation(summary = "Điều chuyển cán bộ sang đơn vị công tác mới")
    public ResponseEntity<Map<String, String>> transferEmployee(
            @Valid @RequestBody TransferEmployeeRequest request) {
        return ResponseEntity.ok(Map.of("message", hrManagerService.transferEmployee(request)));
    }

    @PostMapping("/evaluations/final-approve")
    @PreAuthorize("hasRole('BOARD')")
    @Operation(summary = "Ban Giám hiệu phê duyệt bảng đánh giá đã thẩm định")
    public ResponseEntity<String> finalApprove(@RequestParam Integer unitId, @RequestParam(required = false) Integer year) {
        hrManagerService.finalApproveUnit(unitId, year);
        return ResponseEntity.ok("Đã phê duyệt kết quả đánh giá của đơn vị");
    }

    @PostMapping("/evaluations/final-approve-all")
    @PreAuthorize("hasRole('BOARD')")
    @Operation(summary = "Ban Giám hiệu phê duyệt tất cả đơn vị đủ điều kiện")
    public ResponseEntity<Map<String, String>> finalApproveAll(@RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(Map.of("message", hrManagerService.finalApproveAll(year)));
    }

    @PostMapping("/evaluations/final-reject")
    @PreAuthorize("hasRole('BOARD')")
    @Operation(summary = "Ban Giám hiệu trả bảng đánh giá về đơn vị")
    public ResponseEntity<String> finalReject(
            @RequestParam Integer unitId,
            @RequestParam(required = false) Integer year,
            @RequestParam String reason) {
        hrManagerService.finalRejectUnit(unitId, year, reason);
        return ResponseEntity.ok("Đã trả về bảng đánh giá cho đơn vị chỉnh sửa");
    }

    @PostMapping("/employees/separate")
    @PreAuthorize("hasRole('HR_MANAGER')")
    @Operation(summary = "Ghi nhận nghỉ hưu, thôi việc, chuyển công tác ra ngoài cơ quan và khóa tài khoản")
    public ResponseEntity<Map<String, String>> separateEmployee(
            @Valid @RequestBody SeparateEmployeeRequest request) {
        return ResponseEntity.ok(Map.of("message", hrManagerService.separateEmployee(request)));
    }

    @GetMapping("/employees/separated")
    @PreAuthorize("hasRole('HR_MANAGER')")
    @Operation(summary = "Danh sách cán bộ đã nghỉ")
    public ResponseEntity<List<SeparatedEmployeeDTO>> getSeparatedEmployees() {
        return ResponseEntity.ok(hrManagerService.getSeparatedEmployees());
    }

    @GetMapping("/employees/retiring-soon")
    @PreAuthorize("hasRole('HR_MANAGER')")
    @Operation(summary = "Lấy danh sách cán bộ cận tuổi nghỉ hưu (còn <= 3 năm) toàn cơ quan để quy hoạch kế thừa")
    public ResponseEntity<List<RetiringSoonEmployeeDTO>> getRetiringSoonEmployees() {
        return ResponseEntity.ok(hrManagerService.getRetiringSoonEmployees());
    }
}

