
package com.smartsplit.backend.repository;

import com.smartsplit.backend.entity.Budget;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    // Find a user's budget for a particular month and year
    Optional<Budget> findByUserIdAndYearAndMonth(
            Long userId,
            int year,
            int month
    );
}