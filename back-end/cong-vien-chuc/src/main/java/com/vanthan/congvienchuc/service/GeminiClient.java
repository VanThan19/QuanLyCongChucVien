package com.vanthan.congvienchuc.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vanthan.congvienchuc.exception.BadRequestException;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Gọi Gemini qua Interactions API. Luôn gửi store=false để Google không lưu lại lượt hỏi để truy xuất sau.
 * Ở mức miễn phí Google vẫn có thể dùng nội dung gửi lên để cải thiện sản phẩm.
 * Không ghi khóa API hay nội dung gửi đi vào log.
 */
@Slf4j
@Component
public class GeminiClient {

    private static final URI ENDPOINT = URI.create("https://generativelanguage.googleapis.com/v1beta/interactions");

    private final ObjectMapper mapper = new ObjectMapper();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final String apiKey;
    private final String model;
    private final String fallbackModel;

    public GeminiClient(
            @Value("${app.ai.api-key:}") String apiKey,
            @Value("${app.ai.model:gemini-3.5-flash-lite}") String model,
            @Value("${app.ai.fallback-model:gemini-3.1-flash-lite}") String fallbackModel) {
        this.apiKey = apiKey.trim();
        this.model = model.trim();
        this.fallbackModel = fallbackModel.trim();
    }

    /**
     * @param input  chuỗi câu hỏi, hoặc danh sách khối {type, text | data + mime_type}
     * @param schema JSON schema nếu cần kết quả dạng JSON, null nếu cần văn bản thường
     */
    public String generate(String systemInstruction, Object input, Map<String, Object> schema) {
        if (apiKey.isEmpty()) {
            throw new BadRequestException(
                    "Chưa cấu hình khóa AI. Tạo tệp ai-key.local trong thư mục back-end với dòng app.ai.api-key=KHÓA_CỦA_BẠN rồi khởi động lại.");
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("system_instruction", systemInstruction);
        body.put("input", input);
        body.put("store", false);
        if (schema != null) {
            body.put("response_format", Map.of("type", "text", "mime_type", "application/json", "schema", schema));
        }
        try {
            HttpResponse<String> response = null;
            // Mô hình chính quá tải, hết hạn mức hoặc quá chậm thì chuyển sang mô hình dự phòng (hạn mức tính riêng từng mô hình)
            try {
                response = send(body, model, Duration.ofSeconds(30));
            } catch (HttpTimeoutException e) {
                log.warn("Mô hình {} không trả lời kịp", model);
            }
            if (response == null || response.statusCode() == 503 || response.statusCode() == 429) {
                response = send(body, fallbackModel, Duration.ofSeconds(60));
            }
            if (response.statusCode() != 200) {
                throw failure(response.statusCode(), response.body());
            }
            return outputText(mapper.readTree(response.body()));
        } catch (IOException e) {
            log.warn("Không gọi được Gemini: {}", e.getClass().getSimpleName());
            throw new BadRequestException("Không kết nối được dịch vụ AI. Kiểm tra mạng rồi thử lại.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BadRequestException("Yêu cầu tới dịch vụ AI bị ngắt.");
        }
    }

    private HttpResponse<String> send(Map<String, Object> body, String modelName, Duration timeout)
            throws IOException, InterruptedException {
        body.put("model", modelName);
        HttpRequest request = HttpRequest.newBuilder(ENDPOINT)
                .timeout(timeout)
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)
                .header("Api-Revision", "2026-05-20")
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                .build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }

    static String outputText(JsonNode response) {
        StringBuilder text = new StringBuilder();
        for (JsonNode step : response.path("steps")) {
            if (!"model_output".equals(step.path("type").asText())) {
                continue;
            }
            for (JsonNode content : step.path("content")) {
                if ("text".equals(content.path("type").asText())) {
                    text.append(content.path("text").asText());
                }
            }
        }
        if (text.isEmpty()) {
            throw new BadRequestException("Dịch vụ AI không trả về nội dung. Hãy thử lại.");
        }
        return text.toString();
    }

    private BadRequestException failure(int status, String body) {
        String detail = "";
        try {
            detail = mapper.readTree(body).path("error").path("message").asText("");
        } catch (IOException ignored) {
            // phản hồi không phải JSON, chỉ dùng mã trạng thái
        }
        log.warn("Gemini trả về mã {}: {}", status, detail);
        return new BadRequestException(switch (status) {
            case 401, 403 -> "Khóa AI không hợp lệ hoặc không có quyền dùng mô hình.";
            case 503 -> "Dịch vụ AI đang quá tải. Chờ một lúc rồi thử lại.";
            case 429 -> "Đã hết hạn mức gọi AI. Chờ một lúc rồi thử lại.";
            default -> "Dịch vụ AI báo lỗi (mã " + status + "). " + detail;
        });
    }

    /** Kết quả JSON theo schema. */
    public JsonNode generateJson(String systemInstruction, Object input, Map<String, Object> schema) {
        try {
            return mapper.readTree(generate(systemInstruction, input, schema));
        } catch (IOException e) {
            throw new BadRequestException("Dịch vụ AI trả về dữ liệu không đúng dạng. Hãy thử lại.");
        }
    }

    static Map<String, Object> textSchema() {
        return Map.of("type", "string");
    }

    static Map<String, Object> listSchema() {
        return Map.of("type", "array", "items", textSchema());
    }

    static Map<String, Object> objectSchema(Map<String, Object> properties) {
        return Map.of("type", "object", "properties", properties, "required", List.copyOf(properties.keySet()));
    }
}
