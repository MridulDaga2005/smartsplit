
package com.smartsplit.backend.service;

import com.smartsplit.backend.dto.BudgetSummaryResponse;
import com.smartsplit.backend.entity.Budget;
import com.smartsplit.backend.entity.User;
import com.smartsplit.backend.repository.BudgetRepository;
import com.smartsplit.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final UserRepository userRepository;
    private final ExpenseService expenseService;

    public BudgetService(
            BudgetRepository budgetRepository,
            UserRepository userRepository,
            ExpenseService expenseService) {
        this.budgetRepository = budgetRepository;
        this.userRepository = userRepository;
        this.expenseService = expenseService;
    }

    // Create or update a user's budget for a particular month
    @Transactional
    public Budget setBudget(
            Long userId,
            BigDecimal amount,
            int year,
            int month) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Budget amount must be greater than zero");
        }

        if (month < 1 || month > 12) {
            throw new IllegalArgumentException(
                    "Month must be between 1 and 12");
        }

        if (year < 1) {
            throw new IllegalArgumentException("Year must be valid");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        Budget budget = budgetRepository
                .findByUserIdAndYearAndMonth(userId, year, month)
                .orElseGet(Budget::new);

        budget.setUser(user);
        budget.setAmount(amount);
        budget.setYear(year);
        budget.setMonth(month);

        return budgetRepository.save(budget);
    }

    // Retrieve a user's budget for a particular month
    @Transactional(readOnly = true)
    public Budget getBudget(Long userId, int year, int month) {

        if (month < 1 || month > 12) {
            throw new IllegalArgumentException(
                    "Month must be between 1 and 12");
        }

        if (year < 1) {
            throw new IllegalArgumentException("Year must be valid");
        }

        return budgetRepository
                .findByUserIdAndYearAndMonth(userId, year, month)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Budget not found for this month"));
    }

    // Calculate budget usage and remaining amount
    @Transactional(readOnly = true)
    public BudgetSummaryResponse getBudgetSummary(
            Long userId,
            int year,
            int month) {

        Budget budget = getBudget(userId, year, month);

        BigDecimal totalSpent =
                expenseService.getMonthlyExpenseTotal(userId, year, month);

        BigDecimal remainingAmount =
                budget.getAmount().subtract(totalSpent);

        BigDecimal percentageSpent = totalSpent
                .multiply(BigDecimal.valueOf(100))
                .divide(budget.getAmount(), 2, RoundingMode.HALF_UP);

        return new BudgetSummaryResponse(
                userId,
                year,
                month,
                budget.getAmount(),
                totalSpent,
                remainingAmount,
                percentageSpent
        );
    }
}