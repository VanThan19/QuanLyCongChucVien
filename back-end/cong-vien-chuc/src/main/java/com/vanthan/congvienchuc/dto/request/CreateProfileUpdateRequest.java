package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu yêu cầu bổ sung / cập nhật lý lịch viên chức từ cán bộ.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateProfileUpdateRequest {

    @NotBlank(message = "Tiêu đề yêu cầu không được để trống")
    @Size(max = 200, message = "Tiêu đề yêu cầu tối đa 200 ký tự")
    private String requestTitle;

    private String requestDescription;

    private String field;

    private String currentValue;

    private String requestedValue;

    private String requestedChanges;

    private String verifyPassword;
}
