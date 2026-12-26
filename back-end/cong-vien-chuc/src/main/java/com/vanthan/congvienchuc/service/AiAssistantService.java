package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.AiCertificateParseResult;
import com.vanthan.congvienchuc.dto.AiUnitReportDTO;
import org.springframework.web.multipart.MultipartFile;

public interface AiAssistantService {

    /**
     * Bóc tách văn bằng, chứng chỉ ngoại ngữ, bằng cấp chuyên môn bằng AI.
     */
    AiCertificateParseResult parseCertificateDocument(MultipartFile file, String sampleType, String ocrText);

    /**
     * Phân tích tổng thể 100 cán bộ của đơn vị và tự động sinh Báo cáo chiến lược cho Trưởng đơn vị.
     */
    AiUnitReportDTO generateUnitExecutiveReport(Integer year);
}

