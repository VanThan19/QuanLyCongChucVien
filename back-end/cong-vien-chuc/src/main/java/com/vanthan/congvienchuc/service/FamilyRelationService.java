package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.FamilyRelationDTO;
import com.vanthan.congvienchuc.dto.request.FamilyRelationRequest;
import java.util.List;

public interface FamilyRelationService {

    /**
     * Lấy danh sách quan hệ gia đình của một cán bộ.
     *
     * @param employeeId mã cán bộ
     * @return danh sách quan hệ gia đình
     */
    List<FamilyRelationDTO> getByEmployeeId(Integer employeeId);

    /**
     * Thêm mới một quan hệ gia đình cho cán bộ.
     *
     * @param employeeId mã cán bộ
     * @param request dữ liệu quan hệ gia đình cần thêm
     * @return quan hệ gia đình vừa tạo
     */
    FamilyRelationDTO create(Integer employeeId, FamilyRelationRequest request);

    /**
     * Cập nhật thông tin quan hệ gia đình theo ID.
     *
     * @param id mã bản ghi quan hệ gia đình
     * @param request dữ liệu cập nhật
     * @return quan hệ gia đình sau khi cập nhật
     */
    FamilyRelationDTO update(Integer id, FamilyRelationRequest request);

    /**
     * Xóa một bản ghi quan hệ gia đình theo ID.
     *
     * @param id mã bản ghi quan hệ gia đình
     */
    void delete(Integer id);
}

