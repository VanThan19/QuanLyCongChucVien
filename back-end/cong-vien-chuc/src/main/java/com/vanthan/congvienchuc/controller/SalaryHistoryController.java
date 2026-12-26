package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.PayRiseWarningDTO;
import com.vanthan.congvienchuc.dto.response.SalaryHistoryDTO;
import com.vanthan.congvienchuc.dto.request.SaveSalaryHistoryRequest;
import com.vanthan.congvienchuc.service.SalaryHistoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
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
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/salary")
@RequiredArgsConstructor
@Validated
@Tag(name = "Quản lý Lương & Cảnh báo Nâng bậc lương", description = "Lịch sử ngạch bậc lương, phụ cấp và thuật toán cảnh báo nâng lương thường xuyên theo chu kỳ 36 tháng")
public class SalaryHistoryController {

    private final SalaryHistoryService salaryHistoryService;

    @GetMapping("/employee/{employeeId}")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy lịch sử diễn biến ngạch bậc lương của một cán bộ")
    public ResponseEntity<List<SalaryHistoryDTO>> getSalaryHistories(@PathVariable Integer employeeId) {
        return ResponseEntity.ok(salaryHistoryService.getSalaryHistoriesByEmployeeId(employeeId));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Thêm quyết định nâng bậc lương mới cho cán bộ")
    public ResponseEntity<SalaryHistoryDTO> createSalaryHistory(
            @Valid @RequestBody SaveSalaryHistoryRequest request) {
        return ResponseEntity.ok(salaryHistoryService.saveSalaryHistory(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Cập nhật thông tin bản ghi lương")
    public ResponseEntity<SalaryHistoryDTO> updateSalaryHistory(
            @PathVariable Integer id,
            @Valid @RequestBody SaveSalaryHistoryRequest request) {
        return ResponseEntity.ok(salaryHistoryService.updateSalaryHistory(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Xóa bản ghi lương")
    public ResponseEntity<Void> deleteSalaryHistory(@PathVariable Integer id) {
        salaryHistoryService.deleteSalaryHistory(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/upcoming-pay-rises")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER')")
    @Operation(summary = "Danh sách cảnh báo cán bộ đến hạn / sắp đến hạn nâng bậc lương thường xuyên")
    public ResponseEntity<List<PayRiseWarningDTO>> getUpcomingPayRises(
            @RequestParam(required = false, defaultValue = "6") Integer months) {
        return ResponseEntity.ok(salaryHistoryService.getUpcomingPayRises(months));
    }
}
