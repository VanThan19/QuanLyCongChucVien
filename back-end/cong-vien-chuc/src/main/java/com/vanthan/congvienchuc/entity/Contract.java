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
@Table(name = "Contracts")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Contract {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ContractId")
    private Integer contractId;

    @Column(name = "EmployeeId", nullable = false)
    private Integer employeeId;

    @Column(name = "ContractNumber", nullable = false, length = 100)
    private String contractNumber;

    @Column(name = "ContractType", nullable = false, length = 50)
    private String contractType; // XAC_DINH_THOI_HAN, KHONG_XAC_DINH_THOI_HAN (dữ liệu cũ có thể còn THU_VIEC)

    @Column(name = "SignDate", nullable = false)
    private LocalDate signDate;

    @Column(name = "EffectiveDate", nullable = false)
    private LocalDate effectiveDate;

    @Column(name = "ExpirationDate")
    private LocalDate expirationDate;

    @Column(name = "PositionTitle", length = 150)
    private String positionTitle;

    @Column(name = "SignerName", length = 150)
    private String signerName;

    @Column(name = "SignerPosition", length = 150)
    private String signerPosition;

    @Column(name = "AttachmentUrl", length = 500)
    private String attachmentUrl;

    @Column(name = "Notes", length = 500)
    private String notes;

    @Column(name = "Status", nullable = false, length = 50)
    private String status; // ACTIVE, TERMINATED, RENEWED

    @Column(name = "CreatedAt", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null) {
            status = "ACTIVE";
        }
    }
}
