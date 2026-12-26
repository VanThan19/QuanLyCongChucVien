package com.vanthan.congvienchuc.dto.response;

import java.util.List;

/** Các điểm vô lý của một hồ sơ. */
public record DataIssueDTO(Integer employeeId, String employeeCode, String fullName, String unitName,
        List<Issue> issues) {

    /** @param error true là chắc chắn sai, false là cần người xem lại */
    public record Issue(boolean error, String message) {}
}
