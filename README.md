# Artist Columns for Cider

A [Cider](https://cider.sh) plugin that brings back the Artists view from the macOS Music app: pick an artist in the left pane, and the right pane lists that artist's albums, each with its cover and full track list.

![Artist list on the left, the selected artist's albums with track lists on the right](docs/screenshot.png)

## Features

- Replaces the library **Artists** page (sidebar "Artists" / Ctrl+4) with a two-pane view.
- Left pane: your library artists, alphabetical, with a filter box, arrow-key navigation and a draggable divider.
- Right pane: the selected artist's library albums with cover, year, track list, disc headings, **Play** and **Shuffle**.
- Double-click a track (or click its number) to play the album from that track, through Cider's own queue.
- Click a cover or album title to open Cider's album page.
- Right-click a track, cover or album title for Cider's own context menu (add to playlist, play next, favorite, share…).
- Sort albums by year or title, ascending or descending.
- **Cider view** / **Column view** buttons switch between this view and Cider's own Artists page, keeping the selected artist.

## Install

From the Cider Marketplace (once listed), or manually:

1. Download `plugin.js` and `plugin.yml` into a folder named `yesnocancel.artist-columns` inside Cider's `plugins` directory:
   - macOS: `~/Library/Application Support/cider/plugins/`
   - Linux: `~/.config/cider/plugins/`

   Cider 4.0 used `sh.cider.genten` in place of `cider` in these paths.
2. In Cider, open Settings → Extensions → Plugins and enable **Artist Columns**.
3. Click **Artists** in the sidebar.

## Compatibility and limits

- Developed on Cider 4.0.40. Tested on 4.0.40 (Linux and macOS) and 4.1 (macOS), in dark and light mode. Windows is untested, and not every Cider layout has been tried.
- Shows albums that are in your library, not an artist's full catalogue.
- Artists are matched by name when switching between the two views.
- The plugin sits on top of Cider's Artists page and relies on that page's structure, so a Cider update can break it. If the view stops appearing, please open an issue.

## How it works

Plain JavaScript, no build step and no bundled dependencies. It uses what Cider exposes to plugins:

- `CiderApp.v3` for Apple Music API requests (library artists, their albums and tracks),
- `CiderApp.pluginRouter` and the tab store for navigation,
- `CiderApp.config` for its settings (stored under `plugins.yesnocancel.artist-columns`),
- Cider's track-list playback helper for queueing.

Its only network traffic is those Apple Music API requests, made through Cider, and album and artist artwork loaded from Apple. It collects nothing.

## License

MIT
