package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.request.CreateProfileUpdateRequest;
import com.vanthan.congvienchuc.dto.response.ProfileUpdateRequestDTO;
import com.vanthan.congvienchuc.dto.request.ReviewProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.RequestStatus;
import java.util.List;

public interface ProfileUpdateRequestService {

    /**
     * Lấy danh sách yêu cầu bổ sung lý lịch của một cán bộ.
     *
     * @param employeeId mã cán bộ
     * @return danh sách yêu cầu
     */
    List<ProfileUpdateRequestDTO> getByEmployeeId(Integer employeeId);

    /**
     * Lấy danh sách toàn bộ yêu cầu (dành cho quản lý/nhân sự phê duyệt).
     *
     * @param status lọc theo trạng thái (nếu có)
     * @return danh sách yêu cầu
     */
    /** @param unitId lọc theo đơn vị, chỉ Phòng TCCB dùng được. Trưởng đơn vị luôn chỉ thấy đơn vị mình. */
    List<ProfileUpdateRequestDTO> getAll(RequestStatus status, Integer unitId);

    /**
     * Lấy chi tiết một yêu cầu theo ID.
     *
     * @param requestId mã yêu cầu
     * @return thông tin chi tiết yêu cầu
     */
    ProfileUpdateRequestDTO getById(Long requestId);

    /**
     * Tạo yêu cầu bổ sung lý lịch viên chức mới.
     *
     * @param employeeId mã cán bộ
     * @param request dữ liệu yêu cầu
     * @return thông tin yêu cầu vừa tạo
     */
    ProfileUpdateRequestDTO create(Integer employeeId, CreateProfileUpdateRequest request);

    /**
     * Phê duyệt hoặc từ chối yêu cầu bổ sung lý lịch (dành cho nhân sự).
     *
     * @param requestId mã yêu cầu
     * @param request thông tin duyệt/từ chối
     * @return thông tin yêu cầu sau khi xử lý
     */
    ProfileUpdateRequestDTO review(Long requestId, ReviewProfileUpdateRequest request);

    /**
     * Hủy yêu cầu bổ sung lý lịch khi còn đang chờ duyệt (dành cho cán bộ tạo yêu cầu).
     *
     * @param requestId mã yêu cầu
     * @return thông tin yêu cầu sau khi hủy
     */
    ProfileUpdateRequestDTO cancel(Long requestId);
}
