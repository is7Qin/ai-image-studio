# AI Image Studio

A static, browser-only AI image generation workbench. Configuration and API key live entirely in your browser; every request is made directly from the client to the OpenAI-compatible endpoint you configure. No server middleware, no telemetry, no traffic relay.

## Features

- **Text → Image** with style presets, aspect ratio (1:1 / 3:2 / 2:3 / 16:9 / 9:16 / 2:1) and resolution (1K / 2K / 4K, auto-fit to model pixel budget)
- **Image → Image** with drag-drop, paste-from-clipboard, file upload
- **Flood mode** — high-concurrency continuous generation, tight image wall layout
- **Job queue** — multi-prompt batch submission, parallel execution, retry on failure
- **Prompt optimization** via configurable LLM (`/v1/chat/completions`)
- **Model picker** — fetches `/v1/models` and offers a dropdown, per-page model override
- **Quality / output format / background** controls aligned with OpenAI Images spec
- **OpenAI Images compatible** — gpt-image-1.5/2, dall-e-2/3, plus any compatible proxy
- **Persistent gallery** — IndexedDB stores generated images locally
- **Bilingual** — Chinese / English UI toggle
- **Light / dark theme** — Swiss International Style design language in both modes

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v3 (custom CSS-variable theme tokens)
- Zustand (settings + jobs + theme stores) with localStorage persistence
- idb for IndexedDB
- react-i18next for i18n

## Privacy

The app is a static SPA. After the initial HTML/JS/CSS load, **zero traffic touches the host**. Every API call (`/v1/models`, `/v1/images/generations`, `/v1/images/edits`, `/v1/chat/completions`) goes directly from the user's browser to whatever `baseUrl` they configured in Settings. The API key is stored only in `localStorage`.

This means the upstream endpoint must serve CORS headers — see `docker/nginx.conf` notes if you proxy through your own gateway.

## Run locally

```bash
pnpm install
pnpm dev
# open http://localhost:5173
```

## Build

```bash
pnpm build
# static output → dist/
```

## Deploy with Docker

Two-stage build: pnpm install + vite build → nginx serving `dist/`.

```bash
docker compose up -d --build
# open http://localhost:17999
```

The container only serves static files. No server-side proxy, no API forwarding.

## Configuration

First visit lands on Settings. Required:

- **API Base URL** — any OpenAI-compatible endpoint (defaults to `https://hk1.r7z.net`)
- **API Key** — stored only in your browser
- **Default Image Model** / **LLM Model** — pickable from `/v1/models` after fetching, or typed manually

## License

MIT
