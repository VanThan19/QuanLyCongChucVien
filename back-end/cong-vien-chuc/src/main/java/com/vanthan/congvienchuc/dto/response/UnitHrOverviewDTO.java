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
public class UnitHrOverviewDTO {

    private Integer unitId;
    private String unitName;
    private String unitCode;
    private String leaderName;
    private String leaderEmail;
    private int totalStaff;
    private int doctorCount;
    private double doctorPercentage;
    private int masterCount;
    private double masterPercentage;
    private int bachelorCount;
    private int partyMemberCount;
    private double partyMemberPercentage;
    private int retiringSoonCount;
}

