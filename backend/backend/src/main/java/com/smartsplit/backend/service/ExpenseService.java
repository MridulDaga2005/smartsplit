
package com.smartsplit.backend.service;

import com.smartsplit.backend.dto.CategoryExpenseSummary;
import com.smartsplit.backend.entity.Category;
import com.smartsplit.backend.entity.Expense;
import com.smartsplit.backend.entity.User;
import com.smartsplit.backend.repository.CategoryRepository;
import com.smartsplit.backend.repository.ExpenseRepository;
import com.smartsplit.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;

    public ExpenseService(
            ExpenseRepository expenseRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository) {
        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional
    public Expense addExpense(
            BigDecimal amount,
            String description,
            LocalDate expenseDate,
            Long userId,
            Long categoryId) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Amount must be greater than zero");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException("Category not found"));

        Expense expense = new Expense();
        expense.setAmount(amount);
        expense.setDescription(description);
        expense.setExpenseDate(expenseDate);
        expense.setUser(user);
        expense.setCategory(category);

        return expenseRepository.save(expense);
    }

    @Transactional(readOnly = true)
    public List<Expense> getUserExpenses(Long userId) {
        return expenseRepository.findByUserId(userId);
    }

    // Calculate total expenses for a particular month
    @Transactional(readOnly = true)
    public BigDecimal getMonthlyExpenseTotal(Long userId, int year, int month) {

        if (!userRepository.existsById(userId)) {
            throw new IllegalArgumentException("User not found");
        }

        YearMonth yearMonth = YearMonth.of(year, month);
        LocalDate startDate = yearMonth.atDay(1);
        LocalDate endDate = yearMonth.atEndOfMonth();

        List<Expense> expenses =
                expenseRepository.findByUserIdAndExpenseDateBetween(
                        userId, startDate, endDate);

        return expenses.stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    // Retrieve expense totals grouped by category for a particular month
    @Transactional(readOnly = true)
    public List<CategoryExpenseSummary> getCategoryWiseExpenseSummary(
            Long userId, int year, int month) {

        if (!userRepository.existsById(userId)) {
            throw new IllegalArgumentException("User not found");
        }

        YearMonth yearMonth = YearMonth.of(year, month);
        LocalDate startDate = yearMonth.atDay(1);
        LocalDate endDate = yearMonth.atEndOfMonth();

        return expenseRepository.getCategoryWiseExpenseSummary(
                userId, startDate, endDate);
    }
}