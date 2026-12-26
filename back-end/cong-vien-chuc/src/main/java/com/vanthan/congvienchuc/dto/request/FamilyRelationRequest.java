package com.vanthan.congvienchuc.dto.request;

import com.vanthan.congvienchuc.entity.FamilyRelationSide;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu yêu cầu thêm mới hoặc cập nhật quan hệ gia đình.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FamilyRelationRequest {

    @Size(max = 50, message = "Mối quan hệ tối đa 50 ký tự")
    private String relationship;

    @NotBlank(message = "Họ và tên không được để trống")
    @Size(max = 200, message = "Họ và tên tối đa 200 ký tự")
    private String fullName;

    @Min(value = 1800, message = "Năm sinh phải từ năm 1800 trở lên")
    @Max(value = 2200, message = "Năm sinh không vượt quá năm 2200")
    private Integer yearOfBirth;

    @Size(max = 300, message = "Nghề nghiệp tối đa 300 ký tự")
    private String occupation;

    @Size(max = 300, message = "Nơi làm việc tối đa 300 ký tự")
    private String workplace;

    @Size(max = 500, message = "Địa chỉ tối đa 500 ký tự")
    private String address;

    private String details;

    private FamilyRelationSide side;
}

