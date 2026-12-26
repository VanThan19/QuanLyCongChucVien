package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.AiCertificateParseResult;
import com.vanthan.congvienchuc.dto.AiUnitReportDTO;
import com.vanthan.congvienchuc.service.AiAssistantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@Tag(name = "Trợ lý AI Thông minh", description = "Các tính năng AI OCR bóc tách văn bằng và Cố vấn chiến lược nhân sự cho Đơn vị")
public class AiAssistantController {

    private final AiAssistantService aiAssistantService;

    @PostMapping(value = "/parse-certificate", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('EMPLOYEE', 'UNIT_MANAGER', 'HR_OFFICER', 'HR_MANAGER', 'ADMIN')")
    @Operation(summary = "Quét & Bóc tách thông tin văn bằng / chứng chỉ bằng AI")
    public ResponseEntity<AiCertificateParseResult> parseCertificate(
            @RequestPart(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "sampleType", required = false) String sampleType,
            @RequestParam(value = "ocrText", required = false) String ocrText) {
        return ResponseEntity.ok(aiAssistantService.parseCertificateDocument(file, sampleType, ocrText));
    }

    @GetMapping("/unit-executive-report")
    @PreAuthorize("hasAnyRole('UNIT_MANAGER', 'HR_MANAGER')")
    @Operation(summary = "Trợ lý AI phân tích chiến lược đội ngũ và tự động sinh Báo cáo tổng kết đơn vị")
    public ResponseEntity<AiUnitReportDTO> getUnitExecutiveReport(
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(aiAssistantService.generateUnitExecutiveReport(year));
    }
}

