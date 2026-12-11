# UnBlur

AI-powered project requirement analysis platform.

## Run locally

1. Create the backend environment file:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

2. Set a long random `SESSION_SECRET` and a valid `GEMINI_API_KEY` in `backend\.env`.

3. Start the API:

   ```powershell
   Push-Location backend
   node server.js
   Pop-Location
   ```

4. Start the frontend:

   ```powershell
   Push-Location frontend
   npm run dev
   Pop-Location
   ```

The frontend uses `http://127.0.0.1:3000` by default. Register an account before using the analyzer.

## Test

```powershell
Push-Location backend
node --test
Pop-Location
```
