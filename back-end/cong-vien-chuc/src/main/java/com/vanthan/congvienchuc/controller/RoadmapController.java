package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.DataIssueDTO;
import com.vanthan.congvienchuc.dto.response.RoadmapDTO;
import com.vanthan.congvienchuc.service.DataCheckService;
import com.vanthan.congvienchuc.service.RoadmapService;
import io.swagger.v3.oas.annotations.Operation;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class RoadmapController {

    private final RoadmapService roadmapService;
    private final DataCheckService dataCheckService;

    @GetMapping("/me/roadmap")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Lộ trình nâng lương, hợp đồng, nghỉ hưu của chính mình")
    public RoadmapDTO roadmap(@RequestParam(defaultValue = "NONE") RoadmapService.Scenario scenario) {
        return roadmapService.ownRoadmap(scenario);
    }

    @GetMapping("/data-check")
    @PreAuthorize("hasAnyRole('HR_OFFICER', 'HR_MANAGER')")
    @Operation(summary = "Soát mâu thuẫn trong hồ sơ cán bộ")
    public List<DataIssueDTO> dataCheck() {
        return dataCheckService.checkAll();
    }
}
