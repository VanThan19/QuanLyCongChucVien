package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.request.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import com.vanthan.congvienchuc.exception.BadRequestException;
import java.math.BigDecimal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Quy định xếp loại áp dụng theo năm đánh giá.
 * Từ năm cấu hình: thang 100 điểm của Nghị định 233/2026/NĐ-CP (viên chức, Điều 10-12)
 * và Nghị định 335/2025/NĐ-CP (công chức). Các năm trước vẫn theo Nghị định 90/2020/NĐ-CP, không chấm điểm.
 */
@Component
public class EvaluationRules {

    private final int newRulesFromYear;

    public EvaluationRules(@Value("${app.evaluation.new-rules-from-year:2026}") int newRulesFromYear) {
        this.newRulesFromYear = newRulesFromYear;
    }

    public boolean scored(int year) {
        return year >= newRulesFromYear;
    }

    static String decree(boolean scored) {
        return scored ? "NĐ 233/2026/NĐ-CP và NĐ 335/2025/NĐ-CP" : "NĐ 90/2020/NĐ-CP";
    }

    /** Mức cao nhất mà tổng điểm cho phép. */
    static EvaluationClassification levelOf(BigDecimal total) {
        if (total.compareTo(BigDecimal.valueOf(90)) >= 0) return EvaluationClassification.EXCELLENT;
        if (total.compareTo(BigDecimal.valueOf(70)) >= 0) return EvaluationClassification.GOOD;
        if (total.compareTo(BigDecimal.valueOf(50)) >= 0) return EvaluationClassification.SATISFACTORY;
        return EvaluationClassification.UNSATISFACTORY;
    }

    /**
     * Ghi điểm và mức xếp loại vào dòng kết quả, sau khi đối chiếu mức với điểm.
     * Được thấp hơn điểm trong hai trường hợp: đạt từ 90 nhưng xếp Hoàn thành tốt vì tỷ lệ trần,
     * hoặc Không hoàn thành do căn cứ khác ngoài điểm.
     */
    void apply(StaffEvaluation row, SaveStaffEvaluationRequest request, boolean disciplined) {
        EvaluationClassification chosen = request.getClassification();
        BigDecimal general = request.getGeneralScore();
        BigDecimal result = request.getResultScore();
        if (!scored(row.getEvaluationYear()) || chosen == null || chosen == EvaluationClassification.UNRATED) {
            general = null;
            result = null;
        } else {
            if (general == null || result == null) {
                throw new BadRequestException("Vui lòng chấm đủ điểm tiêu chí chung (tối đa 30) và điểm kết quả thực hiện nhiệm vụ (tối đa 70).");
            }
            BigDecimal total = general.add(result);
            EvaluationClassification level = levelOf(total);
            boolean cappedExcellent = level == EvaluationClassification.EXCELLENT && chosen == EvaluationClassification.GOOD;
            boolean otherGround = chosen == EvaluationClassification.UNSATISFACTORY
                    && (disciplined || (request.getNote() != null && !request.getNote().isBlank()));
            if (chosen != level && !cappedExcellent && !otherGround) {
                throw new BadRequestException(chosen == EvaluationClassification.UNSATISFACTORY
                        ? "Xếp Không hoàn thành nhiệm vụ khi điểm từ 50 trở lên thì phải ghi rõ căn cứ ở ô ghi chú."
                        : "Mức xếp loại không khớp với tổng điểm " + total.stripTrailingZeros().toPlainString()
                                + ". Quy định: từ 90 Hoàn thành xuất sắc, từ 70 Hoàn thành tốt, từ 50 Hoàn thành, dưới 50 Không hoàn thành.");
            }
        }
        row.setClassification(chosen);
        row.setGeneralScore(general);
        row.setResultScore(result);
    }
}
