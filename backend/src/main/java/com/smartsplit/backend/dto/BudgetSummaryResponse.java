
package com.smartsplit.backend.dto;

import java.math.BigDecimal;

public record BudgetSummaryResponse(
        Long userId,
        int year,
        int month,
        BigDecimal budgetAmount,
        BigDecimal totalSpent,
        BigDecimal remainingAmount,
        BigDecimal percentageSpent
) {
}