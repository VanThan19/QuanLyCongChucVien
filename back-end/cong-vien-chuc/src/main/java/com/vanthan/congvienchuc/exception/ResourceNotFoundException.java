package com.vanthan.congvienchuc.exception;

/**
 * Ném khi không tìm thấy bản ghi còn hiệu lực.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
