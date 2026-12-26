package com.vanthan.congvienchuc.exception;

/** Dữ liệu đã bị người khác sửa kể từ lúc người dùng mở form. */
public class StaleDataException extends RuntimeException {

    public StaleDataException(String message) {
        super(message);
    }
}
