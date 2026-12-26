package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.exception.BadRequestException;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

/** Hỏi đáp quy định: AI chỉ được trả lời theo tài liệu ai/quy-dinh.md, không gửi kèm dữ liệu cán bộ nào. */
@Service
public class RegulationAssistantServiceImpl implements RegulationAssistantService {

    static final int MAX_QUESTION_LENGTH = 500;

    private final GeminiClient gemini;
    private final String instruction;

    public RegulationAssistantServiceImpl(GeminiClient gemini) {
        this.gemini = gemini;
        String document;
        try {
            document = new ClassPathResource("ai/quy-dinh.md").getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        this.instruction = """
                Bạn trả lời câu hỏi về quy định quản lý công chức, viên chức, bằng tiếng Việt, ngắn gọn.
                Chỉ được dùng thông tin trong TÀI LIỆU dưới đây và phải nêu văn bản làm căn cứ nếu tài liệu có ghi.
                Nếu tài liệu không có thông tin để trả lời, nói rõ là chưa có trong tài liệu và đề nghị hỏi Phòng Tổ chức cán bộ. Không suy đoán, không dùng kiến thức ngoài tài liệu.
                Trả lời bằng văn bản thường, không dùng ký hiệu Markdown.

                TÀI LIỆU:
                """ + document;
    }

    @Override
    public String answer(String question) {
        String text = question == null ? "" : question.trim();
        if (text.isEmpty()) {
            throw new BadRequestException("Vui lòng nhập câu hỏi.");
        }
        if (text.length() > MAX_QUESTION_LENGTH) {
            throw new BadRequestException("Câu hỏi dài quá " + MAX_QUESTION_LENGTH + " ký tự.");
        }
        return gemini.generate(instruction, text, null).trim();
    }
}
