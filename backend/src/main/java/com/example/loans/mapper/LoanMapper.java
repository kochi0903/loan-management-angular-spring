package com.example.loans.mapper;

import com.example.loans.dto.LoanDtos;
import com.example.loans.entity.Loan;
import com.example.loans.entity.LoanListing;
import com.example.loans.entity.Repayment;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;

public final class LoanMapper {
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private LoanMapper() {
    }

    public static LoanDtos.LoanView loan(Loan l) {
        return new LoanDtos.LoanView(
                l.getId(),
                l.getLender().getId(),
                l.getLender().getName(),
                l.getBorrower().getId(),
                l.getBorrower().getName(),
                l.getPrincipal(),
                l.getInterestRate(),
                l.getTotalPayable(),
                l.getTotalPayable().subtract(l.getRemainingBalance()),
                l.getRemainingBalance(),
                l.getPurpose(),
                l.getStatus(),
                l.getCreatedAt());
    }

    public static LoanDtos.RepaymentView repayment(Repayment r) {
        return new LoanDtos.RepaymentView(
                r.getId(),
                r.getLoan().getId(),
                r.getAmount(),
                r.getStatus(),
                r.getCreatedAt(),
                r.getConfirmedAt(),
                r.getReference());
    }

    public static LoanDtos.ListingView listing(LoanListing item, long currentUserId) {
        BigDecimal interest = item.getAmount()
                .multiply(item.getInterestRate())
                .divide(HUNDRED, 2, RoundingMode.HALF_UP);
        return new LoanDtos.ListingView(
                item.getId(),
                item.getCreator().getId(),
                item.getCreator().getName(),
                item.getCreator().getRole(),
                item.getType(),
                item.getAmount(),
                item.getInterestRate(),
                item.getAmount().add(interest),
                item.getPurpose(),
                item.getStatus(),
                item.getCreatedLoanId(),
                item.getCreatedAt(),
                Objects.equals(item.getCreator().getId(), currentUserId));
    }
}
