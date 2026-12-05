# neon-forge-ai-builder
Neon Forge AI Builder
# Neon Forge AI Builder

Neon Forge is a private, static AI workspace for prompt experiments, model selection, reusable modules, local memory, and GitHub publishing.

Live site: [onegayunicorn.github.io/neon-forge-ai-builder](https://onegayunicorn.github.io/neon-forge-ai-builder/)

## Features

- Prompt Studio with hosted AI generation
- Model catalog and model selection
- Mini Brain for saved prompt memories
- Module Forge for reusable capabilities
- Optional mature creative profile with self-confirmation
- GitHub connection and commit publishing
- Installable PWA support
- Offline app shell through a service worker
- Responsive desktop and mobile navigation
- Built-in English localization with a standalone fallback

## Project structure

```text
index.html              App markup and fixed screens
styles.css              Responsive visual design
main.js                 App behavior, storage, AI, GitHub, and PWA logic
manifest.json            PWA metadata and install icons
sw.js                   Service worker and offline cache
icons/                  192px and 512px SVG app icons
locales/en.json         English localization catalog
miniapp.i18n.json       Miniapp localization configuration
```

## Run locally

This is a static app and does not require a build step. Serve the project over HTTP so the service worker can register:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080/
```

Opening `index.html` directly from `file://` will not provide the same service-worker or PWA behavior.

## AI runtime

The app uses the Miniapps AI runtime when it is available. Generated responses use the selected hosted model, while workspace state is stored through the Miniapps storage API.

If the runtime is unavailable, the rest of the workspace remains usable, including modules, settings, and GitHub publishing.

## GitHub Pages deployment

1. Push the project files to the repository.
2. Open **Settings → Pages** in GitHub.
3. Choose **Deploy from a branch**.
4. Select the `main` branch and the `/ (root)` folder.
5. Wait for the Pages deployment to complete.
6. Open the HTTPS Pages URL.

The PWA uses relative paths so it works from the repository subpath:

```text
https://onegayunicorn.github.io/neon-forge-ai-builder/
```

## Installing the PWA

Use a supported browser such as Chrome or Edge and open the HTTPS GitHub Pages URL. Reload after the first deployment, then use the browser install control or the **Install app** button in the dashboard.

The app needs all of the following to be served successfully:

- `manifest.json`
- `sw.js`
- `icons/icon-192.svg`
- `icons/icon-512.svg`

If the install option does not appear:

1. Hard-refresh the Pages URL.
2. Open browser developer tools and go to **Application**.
3. Unregister the old service worker.
4. Clear the site storage and reload.
5. Confirm the manifest and both icon URLs return successfully.
6. Make sure the page is using HTTPS, not a local file or an HTTP proxy.

After changing cached app files, update the service-worker cache version in `sw.js` and deploy again.

## GitHub publishing from the app

The Publish screen can commit the workspace files directly to the configured repository.

Use a GitHub fine-grained personal access token with:

- Repository access to `onegayunicorn/neon-forge-ai-builder`
- **Contents: Read and write** permission

The token is held in memory for the current session only. It is not saved in workspace storage or committed to the repository. Never place a token in source files, issue comments, screenshots, or public documentation.
