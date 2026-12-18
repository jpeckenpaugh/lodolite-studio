# Lodolite Studio

The first draft is an empty, full-screen workspace with INDEX in the corner. It uses plain HTML and CSS with mobile safe-area support.

## Local preview

Run `python3 -m http.server 8974 --bind 127.0.0.1` from this directory and open <http://127.0.0.1:8974/>. No build step is required.

INDEX loads from [the shared network script](https://idx.getops.net/idx.js?v=4d672b0); the `data-idx-site="lodolite.studio"` attribute on that script gives local previews the Lodolite guide instead of the generic network guide. If the script is unavailable, the workspace stays blank.

The **Projects** button in the top-left corner toggles between Projects mode and Figures mode. Project cards load from `lodolite-projects.json` into the four wheel slots; deep links: `#projects` (overview) and `#projects/{id}` (focused project). The active project card offers **In Browser** and **Open in new tab** actions on desktop; **In Browser** dispatches `lodolite:embed-project` (with `{ id, slot }`), which the INDEX guide handles by opening the shared embed overlay. The registry is fetched at runtime, so use the local preview server above rather than opening `index.html` directly from disk.
