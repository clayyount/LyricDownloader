(function() {
    console.log("[TTML] inject.js running in MAIN world");

    const songNameCache = {};

    const { fetch: originalFetch } = window;
    window.fetch = async function(...args) {
        const response = await originalFetch(...args);
        const url = typeof args[0] === 'string' ? args[0] : args[0]?.url ?? String(args[0]);

        // Cache song names from catalog API responses
        if (url.includes('/songs/') && !url.includes('syllable-lyrics')) {
            const clone = response.clone();
            queueMicrotask(async () => {
                try {
                    const json = await clone.json();
                    const songs = Array.isArray(json.data) ? json.data : (json.data ? [json.data] : []);
                    songs.forEach(song => {
                        if (song.id && song.attributes?.name) {
                            songNameCache[song.id] = song.attributes.name;
                            console.log("[TTML] cached:", song.id, "->", song.attributes.name);
                        }
                    });
                } catch (e) {}
            });
        }

        if (url.includes('syllable-lyrics')) {
            console.log("[TTML] syllable-lyrics URL matched:", url);
            const idMatch = url.match(/\/songs\/([^/?]+)\/syllable-lyrics/);
            const urlSongId = idMatch?.[1] ?? null;
            console.log("[TTML] song ID from URL:", urlSongId);

            const clone = response.clone();
            queueMicrotask(async () => {
                try {
                    const json = await clone.json();
                    processLyricJson(json, urlSongId);
                } catch (e) {
                    console.error("[TTML] JSON parse failed", e);
                }
            });
        }
        return response;
    };

    function processLyricJson(json, urlSongId) {
        if (!json?.data) {
            console.warn("[TTML] unexpected JSON root:", json);
            return;
        }

        const targetData = Array.isArray(json.data) ? json.data[0] : json.data;
        const attrs = targetData?.attributes;
        if (!attrs) {
            console.warn("[TTML] no attributes block:", targetData);
            return;
        }

        console.log("[TTML] attributes keys:", Object.keys(attrs));

        let ttml = null;
        if (attrs.ttmlLocalization) {
            ttml = attrs.ttmlLocalization;
        } else if (attrs.ttmlLocalizations) {
            if (typeof attrs.ttmlLocalizations === 'string') {
                ttml = attrs.ttmlLocalizations;
            } else if (attrs.ttmlLocalizations.ttml) {
                ttml = attrs.ttmlLocalizations.ttml;
            } else if (Array.isArray(attrs.ttmlLocalizations) && attrs.ttmlLocalizations[0]) {
                ttml = attrs.ttmlLocalizations[0].ttml || attrs.ttmlLocalizations[0];
            }
        }

        const songId = targetData.id || urlSongId || "lyrics";
        const songName = songNameCache[songId]
            || songNameCache[urlSongId]
            || document.querySelector('[data-testid="marquee-text-item"]')?.textContent?.trim()
            || songId;
        console.log("[TTML] song name resolved to:", songName);

        if (ttml) {
            console.log("[TTML] dispatching download event for:", songName);
            window.dispatchEvent(new CustomEvent("AppleMusic_TTML_Found", {
                detail: { ttml, id: songId, name: songName }
            }));
        } else {
            console.warn("[TTML] TTML not found in attributes:", attrs);
        }
    }
})();
