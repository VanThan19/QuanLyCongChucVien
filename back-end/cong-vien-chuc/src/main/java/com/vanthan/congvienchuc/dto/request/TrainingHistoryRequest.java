package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu yêu cầu thêm mới hoặc cập nhật quá trình đào tạo.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrainingHistoryRequest {

    @Size(max = 255, message = "Tên trường / cơ sở đào tạo tối đa 255 ký tự")
    private String schoolName;

    @Size(max = 255, message = "Chuyên ngành đào tạo tối đa 255 ký tự")
    private String major;

    private LocalDate fromDate;

    private LocalDate toDate;

    @Size(max = 100, message = "Hình thức đào tạo tối đa 100 ký tự")
    private String trainingType;

    @Size(max = 255, message = "Văn bằng / Chứng chỉ tối đa 255 ký tự")
    private String certificate;

    private String notes;

    @AssertTrue(message = "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu")
    public boolean isToDateValid() {
        if (fromDate == null || toDate == null) {
            return true;
        }
        return !toDate.isBefore(fromDate);
    }
}

