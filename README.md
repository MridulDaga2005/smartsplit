# SmartSplit

SmartSplit is a personal expense tracker for Indian rupees. Type or dictate a spending note, review each suggested expense and ask questions about your saved transactions in English, Hindi or Hinglish.

**React 19 · Vite 8 · Java 25 · Spring Boot 4 · Spring AI · PostgreSQL · Google Gemini**

## Features

| Page | What you can do |
| --- | --- |
| Dashboard | See spending so far this month, the average per calendar day, transaction count and available budget. |
| Transactions | Add an expense manually or turn a note into up to eight editable drafts. Only confirmed expenses are saved. |
| Budgets | Set an overall spending limit for each month. The available budget card turns orange at 30% remaining and red if spending exceeds the limit. |
| Reports | Compare category totals and their share of monthly spending. |
| Ask SmartSplit | Ask about category spending, budget remaining or changes from the previous month. Listen to the English reply or ask a follow-up. |

The dark interface uses a desktop sidebar and mobile bottom navigation. Manual tracking, reports and chat shortcuts work without a Gemini key.

> **Local demo:** The UI uses a shared account (user ID 1). Use a dedicated development database. The repository contains no transaction history or local database credentials.

## Local development

Install JDK 25, Node.js 24 with npm, and PostgreSQL. The backend includes a Maven wrapper. Run the two apps in separate terminals from the repository root.

1. Set up a PostgreSQL database and supply its connection details through `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD`. You can also set the corresponding `spring.datasource.*` properties in `backend/config/application-local.properties`, which Git ignores.
2. From `backend`, start the Spring Boot API with `./mvnw spring-boot:run` on macOS or Linux, or `.\mvnw.cmd spring-boot:run` on Windows. The backend targets Java 25 (the latest LTS) and serves the API on port 8080.
3. From `smartsplit-frontend`, run `npm ci` and `npm run dev`, then open `http://localhost:5173`.

The frontend currently uses user ID 1. On a fresh database, register the first user through the backend's `POST /api/auth/register` endpoint before adding expenses or budgets. The endpoint accepts a JSON body with `name`, `email`, and `password`. Default expense categories are created at startup.

### Windows PowerShell

Create a database named `smartsplit` first. Set `JAVA_HOME` to your JDK 25 directory. With environment-based configuration, start the backend like this.

```powershell
cd backend
$env:SPRING_DATASOURCE_URL = 'jdbc:postgresql://localhost:5432/smartsplit'
$env:SPRING_DATASOURCE_USERNAME = Read-Host 'PostgreSQL username'
$env:SPRING_DATASOURCE_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'Database password' -AsSecureString)).Password
# Optional for AI features
# $env:GEMINI_API_KEY = [Net.NetworkCredential]::new('', (Read-Host 'Gemini API key' -AsSecureString)).Password
.\mvnw.cmd spring-boot:run
```

In the second terminal, register the demo user once on an empty database, then start Vite.

```powershell
$demo = @{name='Demo'; email='demo@example.com'; password=[guid]::NewGuid().ToString()}
Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/auth/register -ContentType 'application/json' -Body ($demo | ConvertTo-Json)
cd smartsplit-frontend
npm.cmd ci
npm.cmd run dev
```

Open [localhost:5173](http://localhost:5173). Use this exact origin for the backend's development CORS settings. See [frontend notes](smartsplit-frontend/README.md) for build and browser checks.

## AI Expense Inbox

Open **Transactions** and paste a spending note in English, Hindi, or Hinglish. Review the suggested descriptions, amounts, categories, dates, and source text. Edit or discard any draft, then save the expenses you want to keep.

For a demo, click **Use sample note**. The note contains four expenses across two dates. Try a second note such as `Metro ₹35 and bought chai` to demonstrate how a missing amount can be filled in during review.

Create a key in [Google AI Studio](https://aistudio.google.com/apikey). Avoid sensitive information on the free tier. Set `GEMINI_API_KEY` in the backend process environment, then restart Spring Boot. Optionally set `GEMINI_MODEL` to a Gemini model that supports Structured Outputs. The default is `gemini-3.1-flash-lite`. AI requests go through the backend and contain the submitted note, reference date, and available category names. The key stays in the backend. Manual entry works without AI configuration.

Spring Boot checks returned source text against the note and validates the suggested amounts, dates, and category names. Draft creation makes no expense writes. Each confirmed draft goes through the existing expense endpoint and appears in transactions and spending reports.

Run the isolated backend checks from `backend` with `./mvnw -Dtest=ExpenseDraftServiceTest test` or `mvnw.cmd -Dtest=ExpenseDraftServiceTest test` on Windows. These checks use sample model responses and require neither a database nor an API key.

Run the AI feature locally. Before hosting it publicly, add authenticated user sessions, expense ownership checks, and limits on model requests. The current app uses a shared demo user.

## Ask SmartSplit

### Voice controls

On localhost or HTTPS in a supported browser, select English (India) or हिन्दी (भारत) and press **Dictate** in Ask SmartSplit or the AI Expense Inbox. Allow microphone access and speak one phrase. Pause or press **Stop** to finish. Use **Cancel** to keep the previous text. Check amounts and dates, choose another transcription when offered, or type corrections before sending. Only **Save expense** writes an expense.

Try “How much have I spent this month?” or “मैंने इस महीने कितना खर्च किया है?” in chat. **Read aloud** speaks the English reply and its figures using the device's speech engine. Browser speech services may process audio or speech text remotely. SmartSplit receives text only and stores the preferred input language in your browser. If recognition is unavailable, check the microphone permission, language and connection or type instead.

### Questions and shortcuts

Open **Ask SmartSplit** in the sidebar. The three shortcuts work without a key. For custom questions, set the same backend `GEMINI_API_KEY` as the inbox and restart Spring Boot. Try “How much did I spend on food this month?” followed by “And last month?” or “Iss mahine kitna budget bacha hai?”

The browser sends a question and the last report topic to `POST /api/chat`. Gemini receives custom questions, the current month in India, category names and the previous topic. Avoid personal details. Spring AI calls one of three read-only Java tools for demo user 1. Java produces English answers from recorded monthly totals, the overall budget or the change from the previous calendar month. Transaction rows and calculated figures stay local. Comparisons include all recorded expenses in each month, even if the current month is incomplete.

Clear chat or leave the page to forget the conversation. Run `./mvnw "-Dtest=FinanceChatTest,ExpenseDraftServiceTest" test` from `backend` for offline checks.
