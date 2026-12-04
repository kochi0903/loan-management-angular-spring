package com.example.loans.repository;

import com.example.loans.entity.Loan;
import com.example.loans.enums.LoanStatus;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoanRepository extends JpaRepository<Loan, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from Loan l where l.id = :id")
    Optional<Loan> findForUpdate(@Param("id") Long id);

    @Query("select distinct l from Loan l join fetch l.lender join fetch l.borrower where l.id = :id")
    Optional<Loan> findDetailedById(@Param("id") Long id);

    @Query(
            value = "select l from Loan l join fetch l.lender join fetch l.borrower where l.lender.id = :userId or l.borrower.id = :userId",
            countQuery = "select count(l) from Loan l where l.lender.id = :userId or l.borrower.id = :userId")
    Page<Loan> findVisibleDetailed(@Param("userId") Long userId, Pageable pageable);

    @Query(
            value = "select l from Loan l join fetch l.lender join fetch l.borrower where (l.lender.id = :userId or l.borrower.id = :userId) and l.status = :status",
            countQuery = "select count(l) from Loan l where (l.lender.id = :userId or l.borrower.id = :userId) and l.status = :status")
    Page<Loan> findVisibleDetailedByStatus(@Param("userId") Long userId, @Param("status") LoanStatus status, Pageable pageable);
}
