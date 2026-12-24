
package com.smartsplit.backend.repository;

import com.smartsplit.backend.entity.Expense;
import com.smartsplit.backend.dto.CategoryExpenseSummary;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    // Retrieve all expenses for a particular user
    List<Expense> findByUserId(Long userId);

    // Retrieve a user's expenses within a specified date range
    List<Expense> findByUserIdAndExpenseDateBetween(
            Long userId,
            LocalDate startDate,
            LocalDate endDate
    );

    // Calculate total expenses grouped by category
    @Query("""
        SELECT
            c.id AS categoryId,
            c.name AS categoryName,
            SUM(e.amount) AS totalAmount
        FROM Expense e
        JOIN e.category c
        WHERE e.user.id = :userId
          AND e.expenseDate BETWEEN :startDate AND :endDate
        GROUP BY c.id, c.name
        ORDER BY c.name
        """)
    List<CategoryExpenseSummary> getCategoryWiseExpenseSummary(
            @Param("userId") Long userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}