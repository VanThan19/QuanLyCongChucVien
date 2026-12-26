package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu hồ sơ đính kèm, số hóa trả về cho client.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfileAttachmentDTO {

    private Long attachmentId;
    private Integer employeeId;
    private String fileName;
    private String originalFileName;
    private String fileUrl;
    private String fileType;
    private Long fileSize;
    private String category;
    private String description;
    private Integer uploadedBy;
    private String uploaderName;
    private LocalDateTime uploadedAt;
}
