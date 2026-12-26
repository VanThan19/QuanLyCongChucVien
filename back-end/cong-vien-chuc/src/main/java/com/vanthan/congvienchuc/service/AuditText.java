package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/** Soạn nội dung nhật ký dạng "CB010 Nguyễn Văn A: ngạch V.07.01.03, hệ số 2.67". Mục trống được bỏ qua. */
final class AuditText {

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private AuditText() {
    }

    /** Các đối số sau cán bộ là từng cặp nhãn, giá trị. */
    static String of(EmployeeProfile employee, Object... labelsAndValues) {
        List<String> parts = new ArrayList<>();
        for (int i = 0; i < labelsAndValues.length; i += 2) {
            Object value = labelsAndValues[i + 1];
            if (value == null || value.toString().isBlank()) continue;
            String text = value instanceof LocalDate date ? date.format(DATE_FORMAT) : value.toString().trim();
            parts.add((labelsAndValues[i] + " " + text).trim());
        }
        String details = String.join(", ", parts);
        return employee == null ? details
                : employee.getEmployeeCode() + " " + employee.getBirthName() + ": " + details;
    }
}
