package com.vanthan.congvienchuc.dto;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiCertificateParseResult {

    private String certificateType;       // VĂN BẰNG ĐẠI HỌC, THẠC SĨ, TIẾN SĨ, CHỨNG CHỈ NGOẠI NGỮ...
    private String certificateName;       // Tên chính thức của bằng/chứng chỉ
    private String issuer;                // Nơi cấp / Trường đào tạo
    private String major;                 // Chuyên ngành đào tạo
    private String degreeClassification;  // Xếp loại tốt nghiệp (Xuất sắc, Giỏi, Khá...)
    private String certificateNumber;     // Số hiệu bằng / Số vào sổ
    private String issueDate;             // Ngày cấp (yyyy-MM-dd)
    private Double confidenceScore;       // Độ tin cậy của AI (vd: 98.5%)
    private String rawTextSummary;        // Tóm tắt nội dung AI nhận diện được
    private List<String> extractedFields; // Danh sách các trường dữ liệu AI trích xuất được
    private String suggestedFieldToUpdate;// Gợi ý trường lý lịch cần cập nhật
}

