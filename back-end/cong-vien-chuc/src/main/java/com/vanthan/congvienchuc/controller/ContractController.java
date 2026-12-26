package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.ContractDTO;
import com.vanthan.congvienchuc.dto.response.ContractExpiringWarningDTO;
import com.vanthan.congvienchuc.dto.request.SaveContractRequest;
import com.vanthan.congvienchuc.service.ContractService;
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
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
@Validated
@Tag(name = "Quản lý Hợp đồng & Cảnh báo Hết hạn", description = "Quản lý hợp đồng thử việc, xác định và không xác định thời hạn; thuật toán cảnh báo hết hạn HĐ trước 30-60 ngày")
public class ContractController {

    private final ContractService contractService;

    @GetMapping
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Lấy toàn bộ danh sách hợp đồng")
    public ResponseEntity<List<ContractDTO>> getAllContracts() {
        return ResponseEntity.ok(contractService.getAllContracts());
    }

    @GetMapping("/employee/{employeeId}")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy danh sách hợp đồng của một cán bộ")
    public ResponseEntity<List<ContractDTO>> getContractsByEmployee(@PathVariable Integer employeeId) {
        return ResponseEntity.ok(contractService.getContractsByEmployeeId(employeeId));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER', 'EMPLOYEE')")
    @Operation(summary = "Lấy chi tiết hợp đồng theo ID")
    public ResponseEntity<ContractDTO> getContractById(@PathVariable Integer id) {
        return ResponseEntity.ok(contractService.getContractById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Ký hợp đồng làm việc mới")
    public ResponseEntity<ContractDTO> createContract(@Valid @RequestBody SaveContractRequest request) {
        return ResponseEntity.ok(contractService.saveContract(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Cập nhật hoặc gia hạn hợp đồng")
    public ResponseEntity<ContractDTO> updateContract(
            @PathVariable Integer id,
            @Valid @RequestBody SaveContractRequest request) {
        return ResponseEntity.ok(contractService.updateContract(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Xóa bản ghi hợp đồng")
    public ResponseEntity<Void> deleteContract(@PathVariable Integer id) {
        contractService.deleteContract(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/expiring-warnings")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER')")
    @Operation(summary = "Lấy danh sách cảnh báo hợp đồng sắp hết hạn (30 - 60 ngày hoặc đã hết hạn)")
    public ResponseEntity<List<ContractExpiringWarningDTO>> getExpiringWarnings(
            @RequestParam(required = false) Integer unitId,
            @RequestParam(required = false, defaultValue = "60") Integer daysThreshold) {
        return ResponseEntity.ok(contractService.getExpiringContractWarnings(unitId, daysThreshold));
    }
}
