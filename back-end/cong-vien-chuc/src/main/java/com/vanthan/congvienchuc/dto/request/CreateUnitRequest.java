package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.NotBlank;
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
public class CreateUnitRequest {

    @NotBlank(message = "Mã đơn vị không được để trống")
    private String unitCode;

    @NotBlank(message = "Tên đơn vị không được để trống")
    private String unitName;

    private String description;
}

