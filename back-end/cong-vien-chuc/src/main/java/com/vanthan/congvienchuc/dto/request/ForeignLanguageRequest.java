package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu yêu cầu thêm mới hoặc cập nhật chứng chỉ ngoại ngữ.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ForeignLanguageRequest {

    @NotBlank(message = "Tên ngoại ngữ không được để trống")
    @Size(max = 100, message = "Tên ngoại ngữ tối đa 100 ký tự")
    private String language;

    @NotBlank(message = "Trình độ ngoại ngữ không được để trống")
    @Size(max = 50, message = "Trình độ ngoại ngữ tối đa 50 ký tự")
    private String level;

    @NotBlank(message = "Nơi cấp chứng chỉ không được để trống")
    @Size(max = 255, message = "Nơi cấp chứng chỉ tối đa 255 ký tự")
    private String issuer;

    @NotNull(message = "Năm cấp chứng chỉ không được để trống")
    @Min(value = 1950, message = "Năm cấp phải từ 1950 trở lại đây")
    @Max(value = 2100, message = "Năm cấp không hợp lệ")
    private Integer year;
}
