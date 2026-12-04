package com.example.loans.entity;

import com.example.loans.enums.LoanStatus;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "loans")
public class Loan {
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lender_id", nullable = false)
    private Account lender;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "borrower_id", nullable = false)
    private Account borrower;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal principal;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal interestRate = BigDecimal.ZERO.setScale(2, RoundingMode.UNNECESSARY);

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal totalPayable;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal remainingBalance;

    @Column(nullable = false, length = 500)
    private String purpose;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LoanStatus status = LoanStatus.ACTIVE;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @OneToMany(mappedBy = "loan", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private final List<Repayment> repayments = new ArrayList<>();

    protected Loan() {
    }

    public Loan(Account lender, Account borrower, BigDecimal principal, String purpose) {
        this(lender, borrower, principal, BigDecimal.ZERO.setScale(2, RoundingMode.UNNECESSARY), purpose);
    }

    public Loan(Account lender, Account borrower, BigDecimal principal, BigDecimal interestRate, String purpose) {
        this.lender = lender;
        this.borrower = borrower;
        this.principal = principal.setScale(2, RoundingMode.UNNECESSARY);
        this.interestRate = (interestRate == null ? BigDecimal.ZERO : interestRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal interestAmount = this.principal
                .multiply(this.interestRate)
                .divide(HUNDRED, 2, RoundingMode.HALF_UP);
        this.totalPayable = this.principal.add(interestAmount);
        this.remainingBalance = this.totalPayable;
        this.purpose = purpose;
    }

    public Long getId() { return id; }
    public Account getLender() { return lender; }
    public Account getBorrower() { return borrower; }
    public BigDecimal getPrincipal() { return principal; }
    public BigDecimal getInterestRate() { return interestRate; }
    public BigDecimal getTotalPayable() { return totalPayable; }
    public BigDecimal getRemainingBalance() { return remainingBalance; }
    public String getPurpose() { return purpose; }
    public LoanStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Long getVersion() { return version; }
    public List<Repayment> getRepayments() { return repayments; }

    public void apply(BigDecimal amount) {
        remainingBalance = remainingBalance.subtract(amount);
        if (remainingBalance.signum() == 0) {
            status = LoanStatus.PAID;
        }
    }
}
