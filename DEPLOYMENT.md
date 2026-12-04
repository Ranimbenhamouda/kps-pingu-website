# Deploy the KPS website

This project is a static website. It can be hosted on GitHub Pages, Netlify, Cloudflare Pages or any static web host.

## Important files

Keep these files together in the same published root folder:

- `index.html`
- `styles.css`
- `script.js`
- `favicon.ico`, `favicon.png`, `favicon-16.png`, `favicon-32.png`, `apple-touch-icon.png`
- `kps-penguin-mark.png`
- `KPS-PINGU-RUN-CHALLENGE.txt` (ready-to-publish challenge caption)

The HTML file loads the CSS and JavaScript using relative paths. Do not rename or move those files unless you also update the paths in `index.html`. Keep the favicon images in the same published root folder so the KPS penguin appears in the browser tab.

## Option A — GitHub Pages

1. Create a GitHub repository, for example `kps-pingu-website`.
2. Extract the ZIP.
3. Upload **all files** from the extracted project folder to the repository root, including the favicon images.
4. Open **Settings → Pages**.
5. Choose **Deploy from a branch**.
6. Select `main` and `/(root)`, then save.
7. Wait for GitHub Pages to publish the site.
8. Open the public URL in a private/incognito window and test the website and Pingu Run.

## Option B — Netlify Drop

1. Extract the ZIP.
2. Open https://app.netlify.com/drop
3. Drag the extracted project folder into the upload area.
4. Wait for the public URL.
5. Test the site from another browser or private window.

## Final checks

- Homepage and navigation open correctly.
- Projects, formations, writeups, technos, events and team sections display.
- Pingu Run is accessible from the main navigation.
- Solo mode works.
- Duo mode displays two tracks and accepts simultaneous controls.
- Mobile layout has no horizontal overflow.
- Best scores and skins persist after refresh in the same browser.

There is no backend or online multiplayer. Duo is local multiplayer on one computer. Best scores are stored in each browser's localStorage.


## Browser favicon cache

After deploying the new version, hard-refresh the page with `Ctrl + F5`. Browsers may cache favicons separately from the page. The icon URLs include a version query (`?v=3`) to request the updated penguin mark.
