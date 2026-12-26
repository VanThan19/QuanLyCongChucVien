package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.EmployeeImportResult;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.service.EmployeeImportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@Tag(name = "Nhập hồ sơ hàng loạt", description = "Lập hồ sơ cán bộ từ file Excel hoặc CSV")
public class EmployeeImportController {

    private final EmployeeImportService employeeImportService;

    @PostMapping(value = "/api/employees/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Kiểm tra (dryRun=true) hoặc lập hồ sơ từ file")
    public ResponseEntity<EmployeeImportResult> importProfiles(
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "true") boolean dryRun) throws IOException {
        if (file.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn file.");
        }
        return ResponseEntity.ok(
                employeeImportService.importProfiles(file.getOriginalFilename(), file.getBytes(), dryRun));
    }
}
