package com.vanthan.congvienchuc.dto.response;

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

    private String certificateType;       // DEGREE, POLITICAL_THEORY, STATE_MANAGEMENT, LANGUAGE, COMPUTER, OTHER
    private String certificateName;
    private String holderName;            // Họ tên in trên văn bằng
    private String issuer;
    private String major;
    private String degreeClassification;
    private String certificateNumber;
    private String issueDate;             // yyyy-MM-dd, rỗng nếu không đọc được
    private String suggestedFieldToUpdate;
    private Boolean ownerMatched;         // null: chưa đối chiếu
    private String ownerExpectedName;
    private String ownerMatchWarning;
}

