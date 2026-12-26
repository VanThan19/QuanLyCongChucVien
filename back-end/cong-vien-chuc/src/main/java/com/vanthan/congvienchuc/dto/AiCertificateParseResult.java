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
    private Boolean sampleData;           // true: các trường văn bằng là dữ liệu mẫu, không đọc từ tệp
    private String rawTextSummary;        // Chữ OCR đọc được trên ảnh, hoặc nội dung mẫu nếu không có OCR
    private List<String> extractedFields; // Danh sách trường của văn bằng mẫu
    private String suggestedFieldToUpdate;// Gợi ý trường lý lịch cần cập nhật
    private Boolean ownerMatched;         // true: khớp chủ sở hữu, false: không khớp, null: chưa đối chiếu
    private String ownerExpectedName;     // Họ tên cán bộ của tài khoản hiện tại
    private String ownerMatchWarning;     // Cảnh báo mềm khi thông tin trên bằng không khớp hồ sơ
}

