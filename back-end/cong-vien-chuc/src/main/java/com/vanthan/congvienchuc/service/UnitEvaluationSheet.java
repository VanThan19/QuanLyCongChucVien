package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * Bảng đánh giá một năm của một đơn vị.
 * Mỗi cán bộ chỉ có một kết quả mỗi năm. Kết quả đã duyệt thuộc về đơn vị đã đánh giá;
 * người chuyển đến mà chưa có kết quả được duyệt thì đơn vị mới đánh giá tiếp.
 */
record UnitEvaluationSheet(Integer unitId, List<Line> lines, boolean scored) {

    enum Kind {
        /** Đơn vị này đánh giá trong năm. */
        OWN,
        /** Đang ở đơn vị này nhưng đã có kết quả được duyệt ở đơn vị khác. */
        RATED_ELSEWHERE,
        /** Đã rời đơn vị sau khi được duyệt kết quả tại đây. */
        MOVED_AWAY
    }

    /**
     * @param row       kết quả đang lưu, null nếu chưa có
     * @param leader    trưởng đơn vị, do Phòng TCCB xếp loại
     * @param selfRated kết quả do chính trưởng đơn vị tự nhập nên không được tính
     */
    record Line(EmployeeProfile employee, StaffEvaluation row, Kind kind, boolean leader, boolean selfRated,
                boolean takenOver) {

        EvaluationClassification classification() {
            if (row == null || selfRated || row.getClassification() == null) {
                return EvaluationClassification.UNRATED;
            }
            return row.getClassification();
        }

        EvaluationStatus status() {
            if (row == null || row.getStatus() == null || takenOver) {
                return EvaluationStatus.DRAFT;
            }
            return row.getStatus();
        }

        /** Đã được duyệt với một mức xếp loại thật, không đổi được nữa. */
        boolean closed() {
            return status() == EvaluationStatus.APPROVED && classification() != EvaluationClassification.UNRATED;
        }

        boolean editableByUnit() {
            return kind == Kind.OWN && !leader;
        }
    }

    Optional<Line> find(Integer employeeId) {
        return lines.stream()
                .filter(line -> Objects.equals(line.employee().getEmployeeId(), employeeId))
                .findFirst();
    }

    /** Những người được tính vào tổng số và tỷ lệ xuất sắc của đơn vị này. */
    List<Line> counted() {
        return lines.stream().filter(line -> line.kind() != Kind.RATED_ELSEWHERE).toList();
    }

    int total() {
        return counted().size();
    }

    int count(EvaluationClassification classification) {
        return (int) counted().stream().filter(line -> line.classification() == classification).count();
    }

    int excellent() {
        return count(EvaluationClassification.EXCELLENT);
    }

    /** Tỷ lệ hoàn thành xuất sắc không vượt quá 20%. */
    int maxExcellent() {
        return maxExcellent(count(EvaluationClassification.GOOD));
    }

    /**
     * Theo quy định mới, 20% tính trên số người Hoàn thành tốt (khoản 6 Điều 12 NĐ 233/2026).
     * Theo NĐ 90 tính trên tổng số người.
     */
    int maxExcellent(int good) {
        return (scored ? good : total()) / 5;
    }

    String capDescription() {
        return "20% " + (scored ? "số người Hoàn thành tốt nhiệm vụ" : "tổng số người")
                + " (" + EvaluationRules.decree(scored) + ")";
    }

    /** Thay đổi từ hiện trạng sang số mới có làm vượt trần, hoặc vượt trần thêm, hay không. */
    boolean breaksCap(int excellent, int good) {
        boolean worse = excellent > excellent() || (scored && good < count(EvaluationClassification.GOOD));
        return worse && excellent > maxExcellent(good);
    }

    boolean exceeding() {
        return excellent() > maxExcellent();
    }

    /** Các kết quả đang lưu của đơn vị này. */
    List<StaffEvaluation> rows() {
        return counted().stream()
                .filter(line -> line.row() != null && !line.takenOver())
                .map(Line::row)
                .toList();
    }

    List<StaffEvaluation> rows(EvaluationStatus status) {
        return rows().stream().filter(row -> row.getStatus() == status).toList();
    }

    /** Còn dòng chờ duyệt, kể cả đánh giá bổ sung sau khi kỳ đã duyệt, thì cả đơn vị đang chờ duyệt. */
    EvaluationStatus status() {
        for (EvaluationStatus status : List.of(
                EvaluationStatus.SUBMITTED, EvaluationStatus.REVIEWED, EvaluationStatus.APPROVED,
                EvaluationStatus.REJECTED)) {
            if (counted().stream().anyMatch(line -> line.status() == status)) {
                return status;
            }
        }
        return EvaluationStatus.DRAFT;
    }
}
