package com.example.loans.repository;

import com.example.loans.entity.Repayment;
import com.example.loans.enums.RepaymentStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RepaymentRepository extends JpaRepository<Repayment, Long> {
    boolean existsByLoanIdAndStatus(Long loanId, RepaymentStatus status);

    Optional<Repayment> findByIdAndLoanId(Long id, Long loanId);

    List<Repayment> findByLoanIdOrderByCreatedAtDesc(Long loanId);
}
