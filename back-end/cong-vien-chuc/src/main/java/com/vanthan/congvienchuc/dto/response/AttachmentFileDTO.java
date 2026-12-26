package com.vanthan.congvienchuc.dto.response;

import org.springframework.core.io.Resource;

/** Nội dung một tệp đính kèm cùng tên và loại tệp để trả về cho trình duyệt. */
public record AttachmentFileDTO(Resource resource, String fileName, String contentType) {
}
