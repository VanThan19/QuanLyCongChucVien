package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;
import java.util.List;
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
public class AiUnitReportDTO {

    private String unitName;
    private Integer unitId;
    private Integer reportYear;
    private String generatedAt;

    // Chỉ số tổng quan
    private Integer totalStaff;
    private Integer doctorCount;
    private Double doctorPercentage;
    private Integer masterCount;
    private Double masterPercentage;
    private Integer bachelorCount;
    private Integer partyMemberCount;
    private Double partyMemberPercentage;

    // Dự báo biến động hưu trí
    private Integer retiringSoonCount;
    private List<RetiringStaffInfo> retiringSoonStaff;

    // Thi đua & Xếp loại
    private Integer excellentCount;
    private Double excellentPercentage;
    private Boolean isExceedingEvaluationLimit;

    // Đánh giá chuyên sâu từ AI
    private String executiveSummary;
    private List<String> strengths;
    private List<String> risksAndChallenges;
    private List<String> strategicRecommendations;

    // Toàn văn văn bản báo cáo chính thức (chuẩn thể thức văn bản hành chính)
    private String generatedReportMarkdown;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RetiringStaffInfo {
        private Integer employeeId;
        private String employeeCode;
        private String fullName;
        private String currentPosition;
        private String gender;
        private Integer birthYear;
        private LocalDate retirementDate;
        private String timeLeftLabel;
    }
}

