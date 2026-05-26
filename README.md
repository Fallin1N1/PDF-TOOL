# PDF Tool Suite

A local iLovePDF-style starter app with a React frontend and an Express API.

## Ready tools

- Merge PDF
- Split PDF into a ZIP of pages
- Extract selected pages
- Rotate all or selected pages
- Read PDF info

## Run

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal. The API runs on `http://localhost:4000`.

## Add More Tools Later

Add a tool entry in `server/tools/registry.js`, then create the processing function and route in `server/index.js`. The frontend reads the registry automatically, so Word, Excel, PPT, image, and more tool groups can share the same layout.
"# PDF-TOOL" 
