package com.vanthan.congvienchuc.dto.response;

import java.util.Map;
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
public class AdminDashboardStatsDTO {

    private long totalUsers;
    private long activeUsers;
    private long lockedUsers;
    private long totalUnits;
    private long totalEmployees;
    private Map<String, Long> roleDistribution;
}

