package com.example.loans.entity;

import com.example.loans.enums.RepaymentStatus;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "repayments")
public class Repayment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "loan_id", nullable = false)
    private Loan loan;
    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private RepaymentStatus status = RepaymentStatus.PENDING;
    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();
    private Instant confirmedAt;
    @Column(length = 255)
    private String reference;

    protected Repayment() { }
    public Repayment(Loan loan, BigDecimal amount, String reference) { this.loan = loan; this.amount = amount; this.reference = reference; }
    public Long getId() { return id; }
    public Loan getLoan() { return loan; }
    public BigDecimal getAmount() { return amount; }
    public RepaymentStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getConfirmedAt() { return confirmedAt; }
    public String getReference() { return reference; }
    public void confirm() { status = RepaymentStatus.CONFIRMED; confirmedAt = Instant.now(); }
    public void reject() { status = RepaymentStatus.REJECTED; confirmedAt = Instant.now(); }
}
