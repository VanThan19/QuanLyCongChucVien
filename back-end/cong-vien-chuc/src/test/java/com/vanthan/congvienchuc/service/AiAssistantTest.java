package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vanthan.congvienchuc.exception.BadRequestException;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class AiAssistantTest {

    private final GeminiClient gemini = mock(GeminiClient.class);
    private final AiAssistantServiceImpl service = new AiAssistantServiceImpl(null, null, null, null, gemini);

    @Test
    @DisplayName("Tệp không phải ảnh hay PDF thì không được gửi cho AI")
    void rejectsOtherFilesBeforeCallingAi() {
        var file = new MockMultipartFile("file", "bang.png", "image/png", "MZ day la file khac".getBytes());

        assertThrows(BadRequestException.class, () -> service.parseCertificateDocument(file));
        verifyNoInteractions(gemini);
    }

    @Test
    @DisplayName("AI bảo không phải văn bằng thì báo lỗi, không điền gì")
    void rejectsNonCertificate() throws Exception {
        when(gemini.generateJson(any(), any(), any()))
                .thenReturn(new ObjectMapper().readTree("{\"isCertificate\": false}"));
        var file = new MockMultipartFile("file", "a.pdf", "application/pdf", "%PDF-1.7".getBytes());

        assertThrows(BadRequestException.class, () -> service.parseCertificateDocument(file));
    }

    @Test
    @DisplayName("Nhận loại tệp theo nội dung")
    void detectsTypeFromContent() {
        assertEquals("application/pdf", AiAssistantServiceImpl.mimeTypeOf("%PDF-1.4".getBytes()));
        assertEquals("image/jpeg", AiAssistantServiceImpl.mimeTypeOf(
                new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0}));
        assertEquals("image/png", AiAssistantServiceImpl.mimeTypeOf(
                "\u0089PNG\r\n".getBytes(StandardCharsets.ISO_8859_1)));
    }

    @Test
    @DisplayName("Chỉ lấy phần chữ của model_output trong phản hồi")
    void readsModelOutput() throws Exception {
        var response = new ObjectMapper().readTree("""
                {"steps": [
                  {"type": "thought", "content": [{"type": "text", "text": "nghĩ"}]},
                  {"type": "model_output", "content": [{"type": "text", "text": "Trả lời"}]}
                ]}""");

        assertEquals("Trả lời", GeminiClient.outputText(response));
    }

    @Test
    @DisplayName("Chưa có khóa AI thì báo cách cấu hình")
    void requiresApiKey() {
        var client = new GeminiClient("", "gemini-3.8-flash", "gemini-3.5-flash-lite");

        assertThrows(BadRequestException.class, () -> client.generate("x", "y", null));
    }

    @Test
    @DisplayName("Câu hỏi rỗng hoặc quá dài thì không gọi AI")
    void validatesQuestion() {
        var assistant = new RegulationAssistantServiceImpl(gemini);

        assertThrows(BadRequestException.class, () -> assistant.answer("  "));
        assertThrows(BadRequestException.class, () -> assistant.answer("a".repeat(501)));
        verifyNoInteractions(gemini);
    }
}
