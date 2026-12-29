# Turing
Code editor and classic cipher toolkit.

- `index.html`: the website
- `api/run.js`: sends code to OnlineCompiler.io and returns the result
- `vercel.json`: Vercel settings

## Deploy
1. Import this repository in Vercel (framework: Other).
2. Add the environment variable `ONLINECOMPILER_API_KEY`.
3. Deploy.

Never commit the key. Code that visitors run is sent to OnlineCompiler.io.
