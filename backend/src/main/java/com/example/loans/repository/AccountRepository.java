package com.example.loans.repository;

import com.example.loans.entity.Account;
import com.example.loans.enums.Role;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AccountRepository extends JpaRepository<Account, Long> {
    Optional<Account> findByEmail(String email);

    @Query("""
            select a from Account a
            where a.role = :role
              and a.id <> :excludeId
              and (:query = '' or lower(a.name) like concat('%', :query, '%') or lower(a.email) like concat('%', :query, '%'))
            order by a.name asc, a.email asc
            """)
    List<Account> searchByRole(
            @Param("role") Role role,
            @Param("excludeId") Long excludeId,
            @Param("query") String query,
            Pageable pageable);
}
