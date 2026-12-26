package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class AiCertificateSampleDataTest {

    private final AiAssistantServiceImpl service = new AiAssistantServiceImpl(null, null, null, null);

    @ParameterizedTest
    @ValueSource(strings = {"IELTS", "MASTER", "DOCTOR", "POLITICAL_THEORY", "MANAGEMENT"})
    @DisplayName("Kết quả quét văn bằng luôn được đánh dấu là dữ liệu mẫu")
    void resultIsMarkedAsSample(String type) {
        assertEquals(true, service.parseCertificateDocument(null, type, null).getSampleData());
    }
}
