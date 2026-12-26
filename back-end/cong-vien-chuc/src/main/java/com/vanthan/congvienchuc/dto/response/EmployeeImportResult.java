package com.vanthan.congvienchuc.dto.response;

import java.util.List;

/**
 * @param total    số dòng dữ liệu đọc được
 * @param imported số hồ sơ đã lập, 0 khi chỉ kiểm tra hoặc còn lỗi
 */
public record EmployeeImportResult(int total, int imported, List<RowError> errors, List<Row> rows) {

    public record RowError(int line, String message) {
    }

    public record Row(int line, String employeeCode, String fullName, String unitName) {
    }
}
