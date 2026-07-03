# Lyric Downloader

A Chrome extension that automatically downloads **time-synced lyrics** while you
listen to music on **Apple Music** or **Spotify** in your browser. Each service
can be toggled on or off independently.

- **Apple Music** → downloads the original word-synced `.ttml` file.
- **Spotify** → downloads line-synced lyrics as `.ttml` or `.lrc` (your choice).

The file is named after the song (e.g. `Reptilia.ttml`) and lands in your normal
Downloads folder.

---

## Installation

This is an unpacked extension (not on the Chrome Web Store), so it's loaded
manually. Works in Chrome, Edge, Brave, Arc, and other Chromium browsers.

1. **Unzip** `LyricDownloader.zip` into a permanent folder.
   > ⚠️ Don't leave it in Downloads or Trash. Chrome loads the extension from
   > this folder every time it starts — if the folder is moved or deleted, the
   > extension stops working.
2. Open your browser and go to **`chrome://extensions`**
   (Edge: `edge://extensions`).
3. Turn on **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the unzipped **`LyricDownloader`** folder.
5. (Optional) Click the puzzle-piece icon in the toolbar and **pin** Lyric
   Downloader so its icon is always visible.

The toolbar icon turns **colored** when at least one service is enabled and
**gray** when both are off.

---

## Usage

1. Click the **Lyric Downloader** toolbar icon to open the popup.
2. Enable the service(s) you want:
   - **Enable Auto Download on Apple Music**
   - **Enable Auto Download on Spotify**
3. For Spotify, choose the **format**:
   - **TTML** – matches the Apple Music file format (line-level timing).
   - **LRC** – classic karaoke lyric format (line-level timing).
4. Open the lyrics for a song:
   - **Apple Music** (`music.apple.com`) — play a song and open its lyrics view.
   - **Spotify** (`open.spotify.com`) — play a song and open the lyrics panel.
5. The lyric file downloads automatically. Done!

Your toggle and format choices are remembered between sessions.

---

## Notes & limitations

- **Only synced lyrics are downloaded.** If a song's lyrics aren't time-synced,
  nothing is saved (an unsynced file would just be a wall of text with no
  timing). Pick songs that show scrolling/highlighted lyrics.
- **Apple lyrics are word-synced; Spotify lyrics are line-synced.** Spotify's API
  only provides per-line timing, so Spotify `.ttml`/`.lrc` files highlight a full
  line at a time rather than word by word.
- **Spotify prefetching is handled.** Spotify quietly pre-loads the *next*
  track's lyrics; the extension detects and ignores those so you only get the
  song you're actually listening to.
- The extension only runs on `music.apple.com` and `open.spotify.com`. It does
  nothing on any other site.

---

## Troubleshooting

- **Nothing downloads** — Confirm the matching toggle is on, that you're on
  `music.apple.com` or `open.spotify.com` (the browser player, not the desktop
  app), and that the song actually has synced lyrics.
- **File is named with a random ID instead of the song** — This can happen in
  unusual playback contexts. Reload the page and try again; if it persists, note
  the song and whether it was a track, music video, or podcast.
- **After editing extension files** — return to `chrome://extensions` and click
  the **reload** (↻) icon on the Lyric Downloader card.

---

## What's inside

| File | Purpose |
|------|---------|
| `manifest.json` | Extension configuration |
| `popup.html` / `popup.js` | The toolbar popup with toggles + format picker |
| `background.js` | Updates the toolbar icon based on enabled state |
| `inject.js` / `content.js` | Apple Music lyric capture + download |
| `spotify-inject.js` / `spotify-content.js` | Spotify lyric capture + download |
