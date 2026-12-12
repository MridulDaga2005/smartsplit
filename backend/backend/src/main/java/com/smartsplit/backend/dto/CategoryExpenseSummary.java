
package com.smartsplit.backend.dto;

import java.math.BigDecimal;

public interface CategoryExpenseSummary {

    Long getCategoryId();

    String getCategoryName();

    BigDecimal getTotalAmount();
}