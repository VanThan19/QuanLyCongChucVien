package com.vanthan.congvienchuc.exception;

/**
 * Ném khi vi phạm dữ liệu duy nhất, ví dụ trùng mã cán bộ.
 */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}
