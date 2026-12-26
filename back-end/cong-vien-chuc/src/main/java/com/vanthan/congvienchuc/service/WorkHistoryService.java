package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.WorkHistoryDTO;
import com.vanthan.congvienchuc.dto.request.WorkHistoryRequest;
import java.util.List;

public interface WorkHistoryService {

    /**
     * Lấy danh sách quá trình công tác của cán bộ.
     *
     * @param employeeId mã cán bộ
     * @return danh sách quá trình công tác
     */
    List<WorkHistoryDTO> getByEmployeeId(Integer employeeId);

    /**
     * Thêm mới quá trình công tác cho cán bộ.
     *
     * @param employeeId mã cán bộ
     * @param request dữ liệu quá trình công tác cần thêm
     * @return thông tin quá trình công tác vừa tạo
     */
    WorkHistoryDTO create(Integer employeeId, WorkHistoryRequest request);

    /**
     * Cập nhật thông tin quá trình công tác theo ID.
     *
     * @param id mã bản ghi quá trình công tác
     * @param request dữ liệu cập nhật
     * @return thông tin quá trình công tác sau khi cập nhật
     */
    WorkHistoryDTO update(Integer id, WorkHistoryRequest request);

    /**
     * Xóa bản ghi quá trình công tác theo ID.
     *
     * @param id mã bản ghi quá trình công tác
     */
    void delete(Integer id);
}
