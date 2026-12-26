package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu yêu cầu thêm mới hoặc cập nhật lịch sử chức vụ.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PositionHistoryRequest {

    @NotBlank(message = "Chức danh / chức vụ không được để trống")
    @Size(max = 255, message = "Chức danh / chức vụ tối đa 255 ký tự")
    private String positionTitle;

    @Size(max = 255, message = "Đơn vị công tác tối đa 255 ký tự")
    private String unitName;

    private LocalDate fromDate;

    private LocalDate toDate;

    @Size(max = 100, message = "Số quyết định tối đa 100 ký tự")
    private String decisionNumber;

    private LocalDate decisionDate;

    private String notes;

    @AssertTrue(message = "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu")
    public boolean isToDateValid() {
        if (fromDate == null || toDate == null) {
            return true;
        }
        return !toDate.isBefore(fromDate);
    }
}
