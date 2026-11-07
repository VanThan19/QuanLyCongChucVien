package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Thông tin quan hệ gia đình của cán bộ. Khớp bảng FamilyRelations trong CSDL.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "FamilyRelations",
        indexes = {
                @Index(name = "IX_FamilyRelations_EmployeeId", columnList = "EmployeeId")
        }
)
public class FamilyRelation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "RelationId")
    private Integer relationId;

    @Column(name = "EmployeeId", nullable = false)
    private Integer employeeId;

    @Column(name = "Relationship", length = 50)
    private String relationship;

    @Column(name = "FullName", length = 200)
    private String fullName;

    @Column(name = "YearOfBirth")
    private Integer yearOfBirth;

    @Column(name = "Occupation", length = 300)
    private String occupation;

    @Column(name = "Workplace", length = 300)
    private String workplace;

    @Column(name = "Address", length = 500)
    private String address;

    @Column(name = "Details", columnDefinition = "NVARCHAR(MAX)")
    private String details;

    @Enumerated(EnumType.STRING)
    @Column(name = "Side", length = 20)
    private FamilyRelationSide side;

    @Column(name = "CreatedAt", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}

