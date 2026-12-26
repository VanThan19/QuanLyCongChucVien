package com.vanthan.congvienchuc.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.net.URI;
import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.core.PropertyReferenceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(AuthException.class)
    public ProblemDetail handleAuth(AuthException ex, HttpServletRequest request) {
        String title = ex.getStatus() == HttpStatus.FORBIDDEN ? "Tài khoản bị khóa" : "Đăng nhập thất bại";
        if (ex.getStatus() == HttpStatus.TOO_MANY_REQUESTS) {
            title = "Đăng nhập tạm khóa";
        }
        return problem(ex.getStatus(), title, ex.getMessage(), request);
    }

    @ExceptionHandler(ForbiddenException.class)
    public ProblemDetail handleForbidden(ForbiddenException ex, HttpServletRequest request) {
        return problem(HttpStatus.FORBIDDEN, "Không có quyền", ex.getMessage(), request);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex, HttpServletRequest request) {
        return problem(HttpStatus.NOT_FOUND, "Không tìm thấy dữ liệu", ex.getMessage(), request);
    }

    @ExceptionHandler(BadRequestException.class)
    public ProblemDetail handleBadRequest(BadRequestException ex, HttpServletRequest request) {
        return problem(HttpStatus.BAD_REQUEST, "Yêu cầu không hợp lệ", ex.getMessage(), request);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail handleIllegalArgument(IllegalArgumentException ex, HttpServletRequest request) {
        return problem(HttpStatus.BAD_REQUEST, "Yêu cầu không hợp lệ", ex.getMessage(), request);
    }

    @ExceptionHandler(DuplicateResourceException.class)
    public ProblemDetail handleDuplicate(DuplicateResourceException ex, HttpServletRequest request) {
        return problem(HttpStatus.CONFLICT, "Dữ liệu bị trùng", ex.getMessage(), request);
    }

    @ExceptionHandler(StaleDataException.class)
    public ProblemDetail handleStaleData(StaleDataException ex, HttpServletRequest request) {
        return problem(HttpStatus.CONFLICT, "Dữ liệu đã thay đổi", ex.getMessage(), request);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex, HttpServletRequest request) {
        Map<String, String> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(
                        error -> error.getField(),
                        error -> error.getDefaultMessage() == null ? "Giá trị không hợp lệ" : error.getDefaultMessage(),
                        (first, second) -> first));
        ProblemDetail problem = problem(
                HttpStatus.BAD_REQUEST,
                "Dữ liệu không hợp lệ",
                "Vui lòng kiểm tra các trường được báo lỗi",
                request);
        problem.setProperty("fieldErrors", fieldErrors);
        return problem;
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail handleConstraint(ConstraintViolationException ex, HttpServletRequest request) {
        Map<String, String> fieldErrors = ex.getConstraintViolations().stream()
                .collect(Collectors.toMap(
                        violation -> violation.getPropertyPath().toString(),
                        violation -> violation.getMessage(),
                        (first, second) -> first));
        ProblemDetail problem = problem(
                HttpStatus.BAD_REQUEST,
                "Tham số không hợp lệ",
                "Vui lòng kiểm tra các tham số được báo lỗi",
                request);
        problem.setProperty("fieldErrors", fieldErrors);
        return problem;
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail handleTypeMismatch(MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
        String message = "Tham số '" + ex.getName() + "' không đúng kiểu dữ liệu";
        if (ex.getRequiredType() != null && ex.getRequiredType().isEnum()) {
            String allowed = Arrays.stream(ex.getRequiredType().getEnumConstants())
                    .map(Object::toString)
                    .collect(Collectors.joining(", "));
            message = "Tham số '" + ex.getName() + "' không hợp lệ. Giá trị cho phép: " + allowed;
        }
        return problem(HttpStatus.BAD_REQUEST, "Tham số không hợp lệ", message, request);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail handleUnreadable(HttpMessageNotReadableException ex, HttpServletRequest request) {
        String detail = "JSON không hợp lệ hoặc chứa giá trị không đúng kiểu dữ liệu";
        if (ex.getCause() != null && ex.getCause().getMessage() != null) {
            detail += ": " + ex.getCause().getMessage();
        }
        return problem(
                HttpStatus.BAD_REQUEST,
                "JSON không đọc được",
                detail,
                request);
    }

    @ExceptionHandler(PropertyReferenceException.class)
    public ProblemDetail handleBadSort(PropertyReferenceException ex, HttpServletRequest request) {
        return problem(
                HttpStatus.BAD_REQUEST,
                "Tham số sắp xếp không hợp lệ",
                "Không thể sắp xếp theo trường '" + ex.getPropertyName() + "'",
                request);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleDataIntegrity(DataIntegrityViolationException ex, HttpServletRequest request) {
        log.warn("Vi phạm ràng buộc dữ liệu khi lưu hồ sơ cán bộ", ex);
        return problem(
                HttpStatus.CONFLICT,
                "Vi phạm ràng buộc dữ liệu",
                "Không lưu được hồ sơ. Đơn vị có thể không tồn tại, hoặc mã cán bộ đã được sử dụng",
                request);
    }

    private ProblemDetail problem(HttpStatus status, String title, String detail, HttpServletRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setProperty("timestamp", OffsetDateTime.now().toString());
        if (request != null) {
            problem.setInstance(URI.create(request.getRequestURI()));
        }
        return problem;
    }
}
