# SmartSplit frontend

React and Vite provide the dashboard, transaction forms, budget controls, category reports and Ask SmartSplit. See the [project setup](../README.md) for the database, first user and Spring Boot configuration.

## Run locally

From this directory with Node.js 24 and npm installed, run the following commands.

```sh
npm ci
npm run dev
```

On Windows PowerShell, use `npm.cmd` if script execution is restricted. Open [localhost:5173](http://localhost:5173). The API is expected at `http://localhost:8080/api`. Keep Gemini credentials in the backend environment.

## Check your changes

- `npm run build` creates a production bundle in `dist/`.
- `npm run lint` runs ESLint. The Budgets page currently has a known React effect warning treated as an error.
- Try the three chat shortcuts without a key. With Gemini configured, try **Use sample note** under Transactions and verify that discarding a draft leaves the expense list unchanged.
- For voice input, use a supported browser on localhost or HTTPS. Test English and Hindi, cancellation and microphone denial. Typed input remains available.
