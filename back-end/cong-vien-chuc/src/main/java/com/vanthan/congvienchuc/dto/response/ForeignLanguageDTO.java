package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu chứng chỉ ngoại ngữ trả về cho client.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ForeignLanguageDTO {

    private Integer languageId;
    private Integer employeeId;
    private String language;
    private String level;
    private String issuer;
    private Integer year;
    private LocalDateTime createdAt;
}
