package com.vanthan.congvienchuc.dto.response;

import com.vanthan.congvienchuc.entity.FamilyRelationSide;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu quan hệ gia đình trả về cho client.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FamilyRelationDTO {

    private Integer relationId;
    private Integer employeeId;
    private String relationship;
    private String fullName;
    private Integer yearOfBirth;
    private String occupation;
    private String workplace;
    private String address;
    private String details;
    private FamilyRelationSide side;
    private LocalDateTime createdAt;
}

