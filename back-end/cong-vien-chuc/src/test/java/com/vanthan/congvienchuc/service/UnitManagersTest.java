package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class UnitManagersTest {

    private static User user(int id, int unitId, boolean active, String role) {
        return User.builder().userId(id).username("u" + id).unitId(unitId).active(active)
                .roles(Set.of(Role.builder().roleCode(role).active(true).build())).build();
    }

    @Test
    void findsOnlyAnotherActiveManagerOfTheSameUnit() {
        List<User> users = List.of(user(1, 1, true, "UNIT_MANAGER"), user(2, 1, false, "UNIT_MANAGER"),
                user(3, 2, true, "UNIT_MANAGER"), user(4, 1, true, "EMPLOYEE"));

        assertEquals(1, UnitManagers.other(users, 1, 9).orElseThrow().getUserId());
        assertTrue(UnitManagers.other(users, 1, 1).isEmpty());
        assertTrue(UnitManagers.other(users, 3, 9).isEmpty());
    }

    @Test
    void anyoneWithAProfileCountsAsEmployee() {
        User manager = user(1, 1, true, "UNIT_MANAGER");

        assertEquals(List.of("UNIT_MANAGER"), new CustomUserDetails(manager).getRoleCodes());
        assertEquals(List.of("EMPLOYEE", "UNIT_MANAGER"), new CustomUserDetails(manager, true).getRoleCodes());
    }
}
