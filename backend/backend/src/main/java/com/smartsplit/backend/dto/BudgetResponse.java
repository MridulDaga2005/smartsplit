
package com.smartsplit.backend.dto;

import java.math.BigDecimal;

public record BudgetResponse(
        Long id,
        Long userId,
        BigDecimal amount,
        int year,
        int month
) {
}