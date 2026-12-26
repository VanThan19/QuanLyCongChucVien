package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDateTime;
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
public class UnitDTO {

    private Integer unitId;
    private String unitCode;
    private String unitName;
    private String description;
    private Boolean isActive;
    private LocalDateTime createdAt;
}
