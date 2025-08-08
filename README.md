# Vietnamese News Learning MVP (CodeSandbox-ready)

Full-stack sandbox: Vite + React (client) + Express (server).  
The server proxies to OpenAI (Whisper + Chat Completions) so your API key is never exposed to the browser.

## How to run on CodeSandbox
1. Create a new **Node** sandbox or upload this ZIP.
2. Set a Secret: **OPENAI_API_KEY** in the sandbox (Project Settings → Secrets).
3. Wait for dependencies to install automatically.
4. The sandbox should run `npm start` which launches client (Vite, port 5173) + server (Express, port 3000).
   - The Vite dev server proxies `/api/*` to the Express server.
5. Open the web preview and paste a YouTube URL/ID. Click **YouTubeから字幕生成** to transcribe.

### Notes
- Long videos may fail due to resource limits; try short clips first.
- For production, deploy to Vercel/Netlify and move API to serverless functions.
