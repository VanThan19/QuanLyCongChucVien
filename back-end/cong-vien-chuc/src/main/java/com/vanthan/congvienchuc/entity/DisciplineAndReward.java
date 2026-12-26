package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "DisciplineAndRewards")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DisciplineAndReward {

    /**
     * Quyết định kỷ luật có hiệu lực 12 tháng với mọi hình thức (khoản 9 Điều 2 của Nghị định 172/2025/NĐ-CP
     * với công chức và Nghị định 234/2026/NĐ-CP với viên chức).
     */
    private static final int DISCIPLINE_MONTHS = 12;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "RecordId")
    private Integer recordId;

    @Column(name = "EmployeeId", nullable = false)
    private Integer employeeId;

    @Column(name = "RecordType", nullable = false, length = 20)
    private String recordType; // REWARD hoặc DISCIPLINE

    @Column(name = "Category", nullable = false, length = 100)
    private String category; // Giấy khen, Bằng khen, Chiến sĩ thi đua, Khiển trách, Cảnh cáo, Cách chức...

    @Column(name = "DecisionNumber", nullable = false, length = 100)
    private String decisionNumber; // Số quyết định

    @Column(name = "DecisionDate", nullable = false)
    private LocalDate decisionDate;

    @Column(name = "EffectiveDate", nullable = false)
    private LocalDate effectiveDate;

    @Column(name = "ExpirationDate")
    private LocalDate expirationDate; // Ngày hết hiệu lực (xóa kỷ luật)

    @Column(name = "Reason", nullable = false, length = 500)
    private String reason; // Lý do khen thưởng hoặc vi phạm kỷ luật

    @Column(name = "SignerName", length = 150)
    private String signerName; // Người ký quyết định

    @Column(name = "AttachmentUrl", length = 500)
    private String attachmentUrl;

    @Column(name = "CreatedAt", nullable = false)
    private LocalDateTime createdAt;

    public static LocalDate latestDisciplineEnd(LocalDate effectiveDate) {
        return effectiveDate.plusMonths(DISCIPLINE_MONTHS);
    }

    /** Ngày cuối quyết định kỷ luật còn hiệu lực. Bản ghi cũ để trống hoặc ghi quá 12 tháng thì tính 12 tháng. */
    public LocalDate disciplineEnd() {
        LocalDate latest = latestDisciplineEnd(effectiveDate);
        return expirationDate == null || expirationDate.isAfter(latest) ? latest : expirationDate;
    }

    public boolean isDisciplineInForce(LocalDate date) {
        return !disciplineEnd().isBefore(date);
    }

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
