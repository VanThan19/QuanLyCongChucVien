package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Liên kết một tài khoản với đúng một hồ sơ. Khớp bảng UserEmployeeLinks. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "UserEmployeeLinks")
public class UserEmployeeLink {

    @Id
    @Column(name = "UserId")
    private Integer userId;

    @Column(name = "EmployeeId", nullable = false, unique = true)
    private Integer employeeId;

    @Column(name = "CreatedAt", nullable = false)
    private LocalDateTime createdAt;
}
