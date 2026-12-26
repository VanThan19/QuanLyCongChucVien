package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.RoadmapDTO;
import com.vanthan.congvienchuc.entity.StaffCategory;

public interface RoadmapService {

    /** Tình huống giả định để tính thử mốc nâng lương. */
    public enum Scenario {
        NONE, UNSATISFACTORY, REPRIMAND, WARNING, DEMOTION;

        int months(StaffCategory category) {
            return switch (this) {
                case NONE -> 0;
                case UNSATISFACTORY, WARNING -> 6;
                case REPRIMAND -> category == StaffCategory.CONG_CHUC ? 6 : 3;
                case DEMOTION -> 12;
            };
        }
    }

    RoadmapDTO ownRoadmap(Scenario scenario);
}
