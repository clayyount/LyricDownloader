(function() {
    console.log("[Spotify] spotify-inject.js running in MAIN world");

    // Spotify serves timed lyrics from the color-lyrics endpoint, e.g.
    //   https://spclient.wg.spotify.com/color-lyrics/v2/track/{trackId}...
    // The response is JSON: { lyrics: { syncType, lines: [...] }, colors, ... }
    // where each line is { startTimeMs, words, endTimeMs, syllables: [] }.
    const LYRICS_URL = /color-lyrics\/v2\/track\/([^/?]+)/;

    function titleFromDocument() {
        // Spotify sets document.title to e.g. "Reptilia - song and lyrics by The
        // Strokes | Spotify" or "Reptilia • The Strokes". Strip the trailing
        // "| Spotify" and the "song/video ... by <artist>" tail.
        let t = (document.title || '').replace(/\s*[|｜]\s*Spotify\s*$/i, '').trim();
        t = t.replace(/\s*[-–]\s*(song|video|single|album|playlist).*$/i, '').trim();
        t = t.split(/\s+[•·]\s+/)[0].trim();
        if (t && !/^spotify$/i.test(t)) return t;
        return null;
    }

    function resolveSongName(trackId) {
        // The lyrics JSON has no title, so recover it from the player UI. DOM
        // selectors cover regular tracks; mediaSession/document.title also cover
        // music-video and other contexts where those test-ids differ.
        const name =
            document.querySelector('[data-testid="context-item-link"]')?.textContent?.trim()
            || document.querySelector('[data-testid="context-item-info-title"]')?.textContent?.trim()
            || document.querySelector('[data-testid="now-playing-widget"] a')?.textContent?.trim()
            || navigator.mediaSession?.metadata?.title?.trim()
            || titleFromDocument();
        return name || trackId || "lyrics";
    }

    function handleLyricsJson(json, trackId) {
        const lyrics = json?.lyrics;
        const lines = lyrics?.lines;
        if (!Array.isArray(lines) || lines.length === 0) {
            console.warn("[Spotify] no lines in lyrics payload:", json);
            return;
        }
        const songName = resolveSongName(trackId);
        console.log(
            "[Spotify] lyrics found for:", songName,
            "syncType:", lyrics.syncType, "lines:", lines.length
        );
        window.dispatchEvent(new CustomEvent("Spotify_Lyrics_Found", {
            detail: { lines, syncType: lyrics.syncType, name: songName, id: trackId }
        }));
    }

    // --- Intercept fetch ---
    const { fetch: originalFetch } = window;
    window.fetch = async function(...args) {
        const response = await originalFetch(...args);
        const url = typeof args[0] === 'string' ? args[0] : args[0]?.url ?? String(args[0]);
        const m = url.match(LYRICS_URL);
        if (m) {
            const trackId = m[1];
            const clone = response.clone();
            queueMicrotask(async () => {
                try {
                    handleLyricsJson(await clone.json(), trackId);
                } catch (e) {
                    console.error("[Spotify] JSON parse failed", e);
                }
            });
        }
        return response;
    };

    // --- Intercept XHR (Spotify uses this for some API calls) ---
    const XHRopen = XMLHttpRequest.prototype.open;
    const XHRsend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        this.__spotifyLyricsUrl = url;
        return XHRopen.call(this, method, url, ...rest);
    };
    XMLHttpRequest.prototype.send = function(...args) {
        this.addEventListener("load", () => {
            const url = this.__spotifyLyricsUrl || "";
            const m = typeof url === 'string' ? url.match(LYRICS_URL) : null;
            if (!m) return;
            try {
                const json = JSON.parse(this.responseText);
                handleLyricsJson(json, m[1]);
            } catch (e) {
                console.error("[Spotify] XHR JSON parse failed", e);
            }
        });
        return XHRsend.apply(this, args);
    };
})();
