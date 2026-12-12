# SmartSplit

SmartSplit is a personal expense tracker with a spending dashboard, categorized transactions, monthly budgets, and spending reports.

## Local development

1. Set up a PostgreSQL database and supply its connection details through `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD`. You can also set the corresponding `spring.datasource.*` properties in `backend/backend/config/application-local.properties`, which Git ignores.
2. From `backend/backend`, start the Spring Boot API with `./mvnw spring-boot:run` on macOS or Linux, or `mvnw.cmd spring-boot:run` on Windows. The backend targets Java 21 and serves the API on port 8080.
3. From `smartsplit-frontend`, run `npm ci` and `npm run dev`, then open `http://localhost:5173`.

The frontend currently uses user ID 1. On a fresh database, register the first user through the backend's `POST /api/auth/register` endpoint before adding expenses or budgets. The endpoint accepts a JSON body with `name`, `email`, and `password`. Default expense categories are created at startup.
