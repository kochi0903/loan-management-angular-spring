package com.example.loans.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.currency")
public record CurrencyProperties(String code, String symbol) {
    public CurrencyProperties {
        code = (code == null || code.isBlank()) ? "USD" : code.trim().toUpperCase();
        symbol = (symbol == null || symbol.isBlank()) ? "$" : symbol.trim();
    }
}
