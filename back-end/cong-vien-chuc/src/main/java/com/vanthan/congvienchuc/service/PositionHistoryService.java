package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.PositionHistoryDTO;
import com.vanthan.congvienchuc.dto.request.PositionHistoryRequest;
import java.util.List;

public interface PositionHistoryService {

    /**
     * Lấy danh sách lịch sử chức vụ của cán bộ.
     *
     * @param employeeId mã cán bộ
     * @return danh sách lịch sử chức vụ
     */
    List<PositionHistoryDTO> getByEmployeeId(Integer employeeId);

    /**
     * Thêm mới lịch sử chức vụ cho cán bộ.
     *
     * @param employeeId mã cán bộ
     * @param request dữ liệu lịch sử chức vụ cần thêm
     * @return thông tin lịch sử chức vụ vừa tạo
     */
    PositionHistoryDTO create(Integer employeeId, PositionHistoryRequest request);

    /**
     * Cập nhật thông tin lịch sử chức vụ theo ID.
     *
     * @param id mã bản ghi lịch sử chức vụ
     * @param request dữ liệu cập nhật
     * @return thông tin lịch sử chức vụ sau khi cập nhật
     */
    PositionHistoryDTO update(Integer id, PositionHistoryRequest request);

    /**
     * Xóa bản ghi lịch sử chức vụ theo ID.
     *
     * @param id mã bản ghi lịch sử chức vụ
     */
    void delete(Integer id);
}
