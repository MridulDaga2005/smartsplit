
package com.smartsplit.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ExpenseResponse(
        Long id,
        BigDecimal amount,
        String description,
        LocalDate expenseDate,
        Long userId,
        Long categoryId,
        String categoryName
) {
}