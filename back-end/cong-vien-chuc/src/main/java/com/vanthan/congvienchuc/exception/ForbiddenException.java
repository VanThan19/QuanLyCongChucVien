package com.vanthan.congvienchuc.exception;

/** Người dùng đã đăng nhập nhưng không được thao tác trên bản ghi này. */
public class ForbiddenException extends RuntimeException {

    public ForbiddenException(String message) {
        super(message);
    }
}
