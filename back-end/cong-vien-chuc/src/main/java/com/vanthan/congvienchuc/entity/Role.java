package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Vai trò hệ thống. Khớp bảng Roles.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "Roles")
public class Role {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "RoleId")
    private Integer roleId;

    /** ADMIN, HR_MANAGER, UNIT_MANAGER, HR_OFFICER, EMPLOYEE. */
    @Column(name = "RoleCode", nullable = false, unique = true, length = 30)
    private String roleCode;

    @Column(name = "RoleName", nullable = false, length = 100)
    private String roleName;

    @Column(name = "Description", length = 500)
    private String description;

    @Builder.Default
    @Column(name = "IsActive", nullable = false)
    private boolean active = true;
}
