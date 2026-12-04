package com.example.loans.dto;

import com.example.loans.enums.LoanStatus;
import com.example.loans.enums.RepaymentStatus;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import org.springframework.data.domain.Page;

public final class LoanDtos {
    private LoanDtos() {
    }

    public record Create(@NotBlank @Email @Size(max = 254) String borrowerEmail,
            @NotNull @DecimalMin("0.01") @Digits(integer = 17, fraction = 2) BigDecimal principal,
            @NotBlank @Size(max = 500) String purpose) {
    }

    public record Update(@NotBlank @Size(max = 500) String purpose, @NotNull LoanStatus status) {
    }

    public record LoanView(Long id, Long lenderId, String lenderName, Long borrowerId, String borrowerName,
            BigDecimal principal, BigDecimal confirmedAmount, BigDecimal remainingBalance,
            String purpose, LoanStatus status, Instant createdAt) {
    }

    public record RepaymentRequest(@NotNull @DecimalMin("0.01") @Digits(integer = 17, fraction = 2) BigDecimal amount,
            @Size(max = 255) String reference) {
    }

    public record RepaymentView(Long id, Long loanId, BigDecimal amount, RepaymentStatus status, Instant createdAt,
            Instant confirmedAt, String reference) {
    }

    public record PageView<T>(java.util.List<T> content, int page, int size, long totalElements, int totalPages) {
        public static <T> PageView<T> of(Page<T> page) {
            return new PageView<>(page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(),
                    page.getTotalPages());
        }
    }
}
