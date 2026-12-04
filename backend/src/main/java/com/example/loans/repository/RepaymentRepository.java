package com.example.loans.repository;

import com.example.loans.entity.Repayment;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RepaymentRepository extends JpaRepository<Repayment, Long> {
    boolean existsByLoanIdAndStatus(Long loanId, com.example.loans.enums.RepaymentStatus status);
    Optional<Repayment> findByIdAndLoanId(Long id, Long loanId);
}
