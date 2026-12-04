package com.example.loans.service;

import com.example.loans.dto.LoanDtos;
import com.example.loans.entity.Account;
import com.example.loans.entity.Loan;
import com.example.loans.entity.Repayment;
import com.example.loans.enums.RepaymentStatus;
import com.example.loans.enums.Role;
import com.example.loans.enums.LoanStatus;
import com.example.loans.mapper.LoanMapper;
import com.example.loans.repository.AccountRepository;
import com.example.loans.repository.LoanRepository;
import com.example.loans.repository.RepaymentRepository;

import java.math.BigDecimal;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.Locale;

@Service
public class LoanService {
    private final LoanRepository loans;
    private final AccountRepository accounts;
    private final RepaymentRepository repayments;
    public LoanService(LoanRepository loans, AccountRepository accounts, RepaymentRepository repayments) {
        this.loans = loans; this.accounts = accounts; this.repayments = repayments;
    }
    private Account account(long id) { return accounts.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found")); }
    private Loan loan(long id) { return loans.findDetailedById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found")); }
    private Loan lockedLoan(long id) { return loans.findForUpdate(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found")); }
    private void canAccess(Loan l, long userId, Role role) { if (l.getLender().getId() != userId && l.getBorrower().getId() != userId) throw new ResponseStatusException(HttpStatus.FORBIDDEN); }

    @Transactional
    public LoanDtos.LoanView create(LoanDtos.Create request, long lenderId, Role role) {
        if (role != Role.LENDER) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only lenders can create loans");
        Account lender = account(lenderId);
        if (lender.getRole() != Role.LENDER) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only lenders can create loans");
        Account borrower = accounts.findByEmail(request.borrowerEmail().trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Borrower account not found"));
        if (borrower.getRole() != Role.BORROWER) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Account is not a borrower");
        if (borrower.getId().equals(lenderId)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lender and borrower must differ");
        return LoanMapper.loan(loans.save(new Loan(lender, borrower, request.principal().setScale(2), request.purpose().trim())));
    }
    @Transactional(readOnly = true)
    public LoanDtos.PageView<LoanDtos.LoanView> list(int page, int size, String sort, long userId, Role role) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(sort).descending());
        Page<Loan> result = loans.findVisibleDetailed(userId, userId, pageable);
        return LoanDtos.PageView.of(result.map(LoanMapper::loan));
    }
    @Transactional(readOnly = true)
    public LoanDtos.LoanView get(long id, long userId, Role role) { Loan l = loan(id); canAccess(l, userId, role); return LoanMapper.loan(l); }
    @Transactional
    public LoanDtos.LoanView update(long id, LoanDtos.Update request, long userId, Role role) {
        Loan l = loan(id); if (role != Role.ADMIN && l.getLender().getId() != userId) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        l.update(request.purpose().trim(), request.status()); return LoanMapper.loan(l);
    }
    @Transactional
    public void delete(long id, long userId, Role role) {
        Loan l = loan(id); if (role != Role.ADMIN && l.getLender().getId() != userId) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        loans.delete(l);
    }
    @Transactional
    public LoanDtos.RepaymentView requestRepayment(long loanId, LoanDtos.RepaymentRequest request, long userId, Role role) {
        Loan l = lockedLoan(loanId); if (role != Role.BORROWER || l.getBorrower().getId() != userId) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (l.getStatus() != LoanStatus.ACTIVE) throw new ResponseStatusException(HttpStatus.CONFLICT, "Loan is not active");
        if (repayments.existsByLoanIdAndStatus(loanId, RepaymentStatus.PENDING)) throw new ResponseStatusException(HttpStatus.CONFLICT, "A repayment is already pending");
        BigDecimal amount = request.amount().setScale(2); if (amount.compareTo(l.getRemainingBalance()) > 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Repayment exceeds remaining balance");
        return LoanMapper.repayment(repayments.save(new Repayment(l, amount, request.reference() == null ? null : request.reference().trim())));
    }
    @Transactional
    public LoanDtos.RepaymentView confirmRepayment(long loanId, long repaymentId, long userId, Role role) {
        return decideRepayment(loanId, repaymentId, userId, role, true);
    }
    @Transactional
    public LoanDtos.RepaymentView rejectRepayment(long loanId, long repaymentId, long userId, Role role) {
        return decideRepayment(loanId, repaymentId, userId, role, false);
    }
    private LoanDtos.RepaymentView decideRepayment(long loanId, long repaymentId, long userId, Role role, boolean confirm) {
        Loan l = lockedLoan(loanId); if (role != Role.LENDER || l.getLender().getId() != userId) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        Repayment r = repayments.findByIdAndLoanId(repaymentId, loanId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Repayment not found"));
        if (r.getStatus() != RepaymentStatus.PENDING) throw new ResponseStatusException(HttpStatus.CONFLICT, "Repayment already decided");
        if (confirm) {
            if (l.getStatus() != LoanStatus.ACTIVE || r.getAmount().compareTo(l.getRemainingBalance()) > 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Repayment exceeds the active balance");
            r.confirm(); l.apply(r.getAmount());
        } else { r.reject(); }
        return LoanMapper.repayment(r);
    }
    @Transactional(readOnly = true)
    public java.util.List<LoanDtos.RepaymentView> repayments(long loanId, long userId, Role role) { Loan l = loan(loanId); canAccess(l, userId, role); return l.getRepayments().stream().map(LoanMapper::repayment).toList(); }
}
