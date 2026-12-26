package com.vanthan.congvienchuc.dto.response;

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
public class HrDashboardStatsDTO {

    private int totalEmployees;
    private int totalUnits;
    private int totalDoctors;
    private double doctorPercentage;
    private int totalMasters;
    private double masterPercentage;
    private int totalBachelors;
    private int totalPartyMembers;
    private double partyMemberPercentage;
    private int totalRetiringSoon;
    private int pendingProfileRequests;
    private int pendingEvaluations;

    // Chi tiết cơ cấu từng đơn vị trong 10 đơn vị
    private List<UnitHrOverviewDTO> unitOverviews;
}

