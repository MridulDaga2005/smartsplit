
package com.smartsplit.backend.service;

import com.smartsplit.backend.entity.Category;
import com.smartsplit.backend.repository.CategoryRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public void createDefaultCategories() {
        List<String> defaultCategories = List.of(
                "Food",
                "Transport",
                "Shopping",
                "Entertainment",
                "Bills",
                "Health",
                "Education",
                "Travel",
                "Other"
        );

        for (String name : defaultCategories) {
            if (categoryRepository.findByName(name).isEmpty()) {
                Category category = new Category(name);
                categoryRepository.save(category);
            }
        }
    }
}