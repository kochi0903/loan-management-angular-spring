package com.example.loans.mapper;

import com.example.loans.dto.LoanDtos;
import com.example.loans.entity.Loan;
import com.example.loans.entity.Repayment;

public final class LoanMapper {
    private LoanMapper() {
    }

    public static LoanDtos.LoanView loan(Loan l) {
        return new LoanDtos.LoanView(l.getId(), l.getLender().getId(), l.getLender().getName(), l.getBorrower().getId(),
                l.getBorrower().getName(), l.getPrincipal(), l.getPrincipal().subtract(l.getRemainingBalance()),
                l.getRemainingBalance(), l.getPurpose(), l.getStatus(), l.getCreatedAt());
    }

    public static LoanDtos.RepaymentView repayment(Repayment r) {
        return new LoanDtos.RepaymentView(r.getId(), r.getLoan().getId(), r.getAmount(), r.getStatus(),
                r.getCreatedAt(), r.getConfirmedAt(), r.getReference());
    }
}
