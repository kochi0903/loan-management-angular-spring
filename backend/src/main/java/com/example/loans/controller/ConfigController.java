package com.example.loans.controller;

import com.example.loans.config.CurrencyProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/config")
public class ConfigController {
    private final CurrencyProperties currency;

    public ConfigController(CurrencyProperties currency) {
        this.currency = currency;
    }

    public record AppConfig(String currencyCode, String currencySymbol) {
    }

    @GetMapping
    public AppConfig getConfig() {
        return new AppConfig(currency.code(), currency.symbol());
    }
}
