package com.example.loans.service;

import com.example.loans.dto.LoanDtos;
import com.example.loans.entity.Account;
import com.example.loans.entity.Loan;
import com.example.loans.entity.Repayment;
import com.example.loans.enums.LoanStatus;
import com.example.loans.enums.RepaymentStatus;
import com.example.loans.enums.Role;
import com.example.loans.mapper.LoanMapper;
import com.example.loans.repository.AccountRepository;
import com.example.loans.repository.LoanRepository;
import com.example.loans.repository.RepaymentRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LoanService {
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt", "principal", "remainingBalance", "status");

    private final LoanRepository loans;
    private final AccountRepository accounts;
    private final RepaymentRepository repayments;

    public LoanService(LoanRepository loans, AccountRepository accounts, RepaymentRepository repayments) {
        this.loans = loans;
        this.accounts = accounts;
        this.repayments = repayments;
    }

    private Account account(long id) {
        return accounts.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
    }

    private Loan loan(long id) {
        return loans.findDetailedById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found"));
    }

    private Loan lockedLoan(long id) {
        return loans.findForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found"));
    }

    private void requireParticipant(Loan loan, long userId) {
        if (!Objects.equals(loan.getLender().getId(), userId)
                && !Objects.equals(loan.getBorrower().getId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }

    @Transactional
    public LoanDtos.LoanView create(LoanDtos.Create request, long lenderId, Role role) {
        if (role != Role.LENDER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only lenders can create loans");
        }
        Account lender = account(lenderId);
        if (lender.getRole() != Role.LENDER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only lenders can create loans");
        }
        Account borrower = accounts.findByEmail(request.borrowerEmail().trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Borrower account not found"));
        if (borrower.getRole() != Role.BORROWER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Account is not a borrower");
        }
        if (Objects.equals(borrower.getId(), lenderId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lender and borrower must differ");
        }
        BigDecimal principal = request.principal().setScale(2, RoundingMode.UNNECESSARY);
        BigDecimal interestRate = request.interestRate() == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.UNNECESSARY)
                : request.interestRate().setScale(2, RoundingMode.UNNECESSARY);
        return LoanMapper.loan(loans.save(new Loan(lender, borrower, principal, interestRate, request.purpose().trim())));
    }

    @Transactional(readOnly = true)
    public LoanDtos.PageView<LoanDtos.LoanView> list(int page, int size, String sort, LoanStatus status, long userId) {
        String safeSort = ALLOWED_SORT_FIELDS.contains(sort) ? sort : "createdAt";
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100),
                Sort.by(safeSort).descending());
        Page<Loan> result = (status == null)
                ? loans.findVisibleDetailed(userId, pageable)
                : loans.findVisibleDetailedByStatus(userId, status, pageable);
        return LoanDtos.PageView.of(result.map(LoanMapper::loan));
    }

    @Transactional(readOnly = true)
    public LoanDtos.LoanView get(long id, long userId) {
        Loan l = loan(id);
        requireParticipant(l, userId);
        return LoanMapper.loan(l);
    }

    @Transactional
    public LoanDtos.RepaymentView requestRepayment(long loanId, LoanDtos.RepaymentRequest request, long userId, Role role) {
        Loan l = lockedLoan(loanId);
        if (!Objects.equals(l.getBorrower().getId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        if (l.getStatus() != LoanStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Loan is not active");
        }
        if (repayments.existsByLoanIdAndStatus(loanId, RepaymentStatus.PENDING)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A repayment is already pending");
        }
        BigDecimal amount = request.amount().setScale(2, RoundingMode.UNNECESSARY);
        if (amount.compareTo(l.getRemainingBalance()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Repayment exceeds remaining balance");
        }
        String reference = (request.reference() == null || request.reference().isBlank())
                ? null
                : request.reference().trim();
        return LoanMapper.repayment(repayments.save(new Repayment(l, amount, reference)));
    }

    @Transactional
    public LoanDtos.RepaymentView confirmRepayment(long loanId, long repaymentId, long userId, Role role) {
        return decideRepayment(loanId, repaymentId, userId, true);
    }

    @Transactional
    public LoanDtos.RepaymentView rejectRepayment(long loanId, long repaymentId, long userId, Role role) {
        return decideRepayment(loanId, repaymentId, userId, false);
    }

    private LoanDtos.RepaymentView decideRepayment(long loanId, long repaymentId, long userId, boolean confirm) {
        Loan l = lockedLoan(loanId);
        if (!Objects.equals(l.getLender().getId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        Repayment r = repayments.findByIdAndLoanId(repaymentId, loanId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Repayment not found"));
        if (r.getStatus() != RepaymentStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Repayment already decided");
        }
        if (confirm) {
            if (l.getStatus() != LoanStatus.ACTIVE || r.getAmount().compareTo(l.getRemainingBalance()) > 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Repayment exceeds the active balance");
            }
            r.confirm();
            l.apply(r.getAmount());
        } else {
            r.reject();
        }
        return LoanMapper.repayment(r);
    }

    @Transactional(readOnly = true)
    public List<LoanDtos.RepaymentView> repayments(long loanId, long userId) {
        Loan l = loan(loanId);
        requireParticipant(l, userId);
        return repayments.findByLoanIdOrderByCreatedAtDesc(loanId).stream()
                .map(LoanMapper::repayment)
                .toList();
    }
}
