package com.example.loans.dto;

import com.example.loans.enums.ListingStatus;
import com.example.loans.enums.ListingType;
import com.example.loans.enums.LoanStatus;
import com.example.loans.enums.RepaymentStatus;
import com.example.loans.enums.Role;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;

public final class LoanDtos {
    private LoanDtos() {
    }

    public record Create(
            @NotBlank @Email @Size(max = 254) String borrowerEmail,
            @NotNull @DecimalMin("0.01") @Digits(integer = 17, fraction = 2) BigDecimal principal,
            @NotBlank @Size(max = 500) String purpose,
            @DecimalMin("0.00") @DecimalMax("100.00") @Digits(integer = 3, fraction = 2) BigDecimal interestRate) {
    }

    public record LoanView(
            Long id,
            Long lenderId,
            String lenderName,
            Long borrowerId,
            String borrowerName,
            BigDecimal principal,
            BigDecimal interestRate,
            BigDecimal totalPayable,
            BigDecimal confirmedAmount,
            BigDecimal remainingBalance,
            String purpose,
            LoanStatus status,
            Instant createdAt) {
    }

    public record RepaymentRequest(
            @NotNull @DecimalMin("0.01") @Digits(integer = 17, fraction = 2) BigDecimal amount,
            @Size(max = 255) String reference) {
    }

    public record RepaymentView(
            Long id,
            Long loanId,
            BigDecimal amount,
            RepaymentStatus status,
            Instant createdAt,
            Instant confirmedAt,
            String reference) {
    }

    public record AccountSummary(Long id, String name, String email, Role role) {
    }

    public record CreateListing(
            @NotNull ListingType type,
            @NotNull @DecimalMin("0.01") @Digits(integer = 17, fraction = 2) BigDecimal amount,
            @NotNull @DecimalMin("0.00") @DecimalMax("100.00") @Digits(integer = 3, fraction = 2) BigDecimal interestRate,
            @NotBlank @Size(max = 500) String purpose) {
    }

    public record ListingView(
            Long id,
            Long creatorId,
            String creatorName,
            Role creatorRole,
            ListingType type,
            BigDecimal amount,
            BigDecimal interestRate,
            BigDecimal totalPayable,
            String purpose,
            ListingStatus status,
            Long createdLoanId,
            Instant createdAt,
            boolean mine) {
    }

    public record PageView<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
        public static <T> PageView<T> of(Page<T> page) {
            return new PageView<>(page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(),
                    page.getTotalPages());
        }
    }
}
