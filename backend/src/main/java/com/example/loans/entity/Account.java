package com.example.loans.entity;

import com.example.loans.enums.Role;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "accounts", uniqueConstraints = @UniqueConstraint(columnNames = "email"))
public class Account {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;
    @Column(nullable = false, length = 100)
    String name;
    @Column(nullable = false, length = 254)
    String email;
    @Column(nullable = false)
    String passwordHash;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    Role role;

    @OneToMany(mappedBy = "lender", fetch = FetchType.LAZY)
    private final List<Loan> lentLoans = new ArrayList<>();

    @OneToMany(mappedBy = "borrower", fetch = FetchType.LAZY)
    private final List<Loan> borrowedLoans = new ArrayList<>();

    protected Account() {
    }

    public Account(String name, String email, String passwordHash, Role role) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
}
