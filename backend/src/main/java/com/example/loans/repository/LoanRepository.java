package com.example.loans.repository;

import com.example.loans.entity.Loan;

import java.util.Optional;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface LoanRepository extends JpaRepository<Loan, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from Loan l where l.id = :id")
    Optional<Loan> findForUpdate(@Param("id") Long id);
    @Query("select distinct l from Loan l join fetch l.lender join fetch l.borrower where l.id = :id")
    Optional<Loan> findDetailedById(@Param("id") Long id);
    @Query("select l from Loan l join fetch l.lender join fetch l.borrower")
    Page<Loan> findAllDetailed(Pageable pageable);
    @Query("select l from Loan l join fetch l.lender join fetch l.borrower where l.lender.id = :lenderId or l.borrower.id = :borrowerId")
    Page<Loan> findVisibleDetailed(@Param("lenderId") Long lenderId, @Param("borrowerId") Long borrowerId, Pageable pageable);
}
