let spotifyDownloadEnabled = false;
let spotifyFormat = 'ttml'; // 'ttml' | 'lrc'

chrome.storage.local.get(['spotifyEnabled', 'spotifyFormat'], (res) => {
  spotifyDownloadEnabled = res.spotifyEnabled === true;
  if (res.spotifyFormat === 'lrc' || res.spotifyFormat === 'ttml') {
    spotifyFormat = res.spotifyFormat;
  }
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.spotifyEnabled !== undefined) {
    spotifyDownloadEnabled = changes.spotifyEnabled.newValue === true;
  }
  if (changes.spotifyFormat !== undefined) {
    const v = changes.spotifyFormat.newValue;
    if (v === 'lrc' || v === 'ttml') spotifyFormat = v;
  }
});

// Track IDs we've already saved this session, so a track whose lyrics Spotify
// fetches more than once isn't downloaded repeatedly.
const handledTrackIds = new Set();

// ---- formatting helpers ------------------------------------------------

// Format milliseconds as an LRC timestamp: [mm:ss.cc] (centiseconds).
function msToLrcTime(ms) {
  const totalCs = Math.round(Math.max(0, ms) / 10);
  const cs = totalCs % 100;
  const totalS = Math.floor(totalCs / 100);
  const m = Math.floor(totalS / 60);
  const s = totalS % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `[${pad(m)}:${pad(s)}.${pad(cs)}]`;
}

// Format milliseconds as TTML seconds ("12.340"). The app's TTML parser
// accepts plain fractional seconds.
function msToTtmlTime(ms) {
  return (Math.max(0, ms) / 1000).toFixed(3);
}

function escapeXml(s) {
  return (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Spotify only provides line-level timing (syllables are always empty), so
// both outputs are line-level.
function linesToLrc(lines) {
  return lines
    .map((line) => `${msToLrcTime(Number(line.startTimeMs) || 0)}${line.words ?? ''}`)
    .join('\n');
}

// Emit Apple-compatible, line-level TTML: one <p begin end> per line, no word
// spans. The app treats a span-less <p> as a single line-level cue.
function linesToTtml(lines) {
  const body = lines
    .map((line, i) => {
      const beginMs = Number(line.startTimeMs) || 0;
      let endMs = Number(line.endTimeMs) || 0;
      if (!endMs) {
        // Spotify sometimes leaves endTimeMs at 0; fall back to the next line's
        // start (or a short tail for the final line).
        const next = lines[i + 1];
        endMs = next ? (Number(next.startTimeMs) || beginMs) : beginMs + 3000;
      }
      return `      <p begin="${msToTtmlTime(beginMs)}" end="${msToTtmlTime(endMs)}">${escapeXml(line.words || '')}</p>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<tt xmlns="http://www.w3.org/ns/ttml" xmlns:itunes="http://music.apple.com/lyric-ttml-internal">
  <body>
    <div>
${body}
    </div>
  </body>
</tt>`;
}

// ---- current-track detection ------------------------------------------

// Spotify prefetches the *next-in-queue* track's lyrics through the same
// endpoint. To avoid saving those (misnamed as the current track), confirm the
// payload matches the lyrics currently rendered on screen. Normalizing away all
// non-alphanumerics makes the check robust to line wrapping and curly-vs-
// straight punctuation.
function normalize(s) {
  return (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function pickProbe(lines) {
  return lines
    .map((l) => l.words || '')
    .filter((w) => normalize(w).length >= 6)
    .sort((a, b) => b.length - a.length)[0] || '';
}

function isOnScreen(probe) {
  if (!probe) return false;
  return normalize(document.documentElement.innerText).includes(normalize(probe));
}

function resolveSongName(detail) {
  const el = document.querySelector('[data-testid="context-item-link"]')
    || document.querySelector('[data-testid="context-item-info-title"]')
    || document.querySelector('[data-testid="now-playing-widget"] a');
  return el?.textContent?.trim() || detail.name || detail.id || 'lyrics';
}

function download(detail) {
  const { lines } = detail;
  const useTtml = spotifyFormat === 'ttml';
  const content = useTtml ? linesToTtml(lines) : linesToLrc(lines);
  const ext = useTtml ? 'ttml' : 'lrc';
  const mime = useTtml ? 'application/ttml+xml;charset=utf-8' : 'text/plain;charset=utf-8';

  const songName = resolveSongName(detail).replace(/[/\\?%*:|"<>]/g, '-');
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${songName}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// The current track's lyrics may arrive fractionally before Spotify renders
// them, so retry the on-screen check a few times before giving up (a genuine
// prefetch never appears and is correctly dropped).
const RETRY_DELAYS = [200, 500, 1000, 1800];

function tryDownload(detail, probe, attempt) {
  if (!spotifyDownloadEnabled || handledTrackIds.has(detail.id)) return;
  if (isOnScreen(probe)) {
    handledTrackIds.add(detail.id);
    download(detail);
    return;
  }
  if (attempt < RETRY_DELAYS.length) {
    setTimeout(() => tryDownload(detail, probe, attempt + 1), RETRY_DELAYS[attempt]);
  }
}

window.addEventListener("Spotify_Lyrics_Found", (event) => {
  if (!spotifyDownloadEnabled) return;

  const detail = event.detail;
  const { lines, syncType, id } = detail;
  if (syncType !== "LINE_SYNCED") {
    // UNSYNCED tracks have every startTimeMs at 0, which produces useless
    // (all 00:00) output. Skip them rather than download junk.
    console.warn("[Spotify] lyrics are not line-synced (", syncType, ") — skipping download");
    return;
  }
  if (handledTrackIds.has(id)) return;

  tryDownload(detail, pickProbe(lines), 0);
});
