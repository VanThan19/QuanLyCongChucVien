package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;
import java.util.List;

/**
 * Các mốc sắp tới của chính người đang đăng nhập.
 *
 * @param missing những mốc chưa tính được vì hồ sơ thiếu dữ liệu
 */
public record RoadmapDTO(List<Milestone> milestones, List<String> missing) {

    /**
     * @param type        SALARY, CONTRACT, DISCIPLINE, RETIREMENT
     * @param explanation vì sao là ngày này
     * @param baseDate    ngày khi chưa tính giả định, chỉ khác date ở chế độ tính thử
     */
    public record Milestone(String type, LocalDate date, LocalDate baseDate, String title, String explanation,
            boolean overdue) {}
}
