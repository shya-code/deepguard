const BACKEND_URL = "https://unrhythmically-stylar-ari.ngrok-free.dev";

// ── Context menu setup ────────────────────────────────────────────────────────

browser.runtime.onInstalled.addListener(() => {
    browser.contextMenus.create({
        id: "deepguard-scan",
        title: "🛡️ Scan with DeepGuard",
        contexts: ["image", "video"],
    });
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function getEmoji(verdict) {
    switch (verdict) {
        case "FAKE": return "🚨";
        case "LIKELY FAKE": return "⚠️";
        case "UNCERTAIN": return "🤔";
        case "LIKELY REAL": return "✅";
        default: return "🔍";
    }
}

/**
 * Fetch a URL from within the browser (uses browser cookies/session,
 * bypasses hotlink protection) and return a base64-encoded data string.
 */
async function fetchAsBase64(url) {
    const response = await fetch(url, { credentials: "include" });
    if (!response.ok) {
        throw new Error(`Failed to fetch media (HTTP ${response.status})`);
    }
    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// ── Context menu click handler ────────────────────────────────────────────────

browser.contextMenus.onClicked.addListener(async (info) => {
    if (info.menuItemId !== "deepguard-scan") return;

    const mediaUrl = info.srcUrl;
    if (!mediaUrl) {
        browser.notifications.create({
            type: "basic",
            iconUrl: "icon.png",
            title: "❌ DeepGuard: Error",
            message: "Could not determine the media URL.",
        });
        return;
    }

    // 1. Show immediate "scanning" notification
    const scanningId = `deepguard-scanning-${Date.now()}`;
    await browser.notifications.create(scanningId, {
        type: "basic",
        iconUrl: "icon.png",
        title: "🔍 DeepGuard: Scanning…",
        message: "Fetching and analysing media for deepfake manipulation…",
    });

    try {
        // 2. Fetch the media bytes in the browser (has session cookies, bypasses hotlinks)
        let body;
        const urlLower = mediaUrl.toLowerCase().split("?")[0];
        const videoExts = [".mp4", ".mov", ".avi", ".webm"];
        const isVideo = videoExts.some(ext => urlLower.endsWith(ext));

        try {
            const base64Data = await fetchAsBase64(mediaUrl);
            body = JSON.stringify({
                url: mediaUrl,
                image_data: base64Data,
                is_video: isVideo,
            });
        } catch (_fetchErr) {
            // If browser fetch also fails (e.g. CORS on video), fall back to URL-only
            body = JSON.stringify({ url: mediaUrl });
        }

        // 3. POST to backend
        const response = await fetch(`${BACKEND_URL}/analyze`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
        });

        if (!response.ok) {
            const errText = await response.text().catch(() => "");
            let userMsg = `Server responded with status ${response.status}`;
            try {
                const errJson = JSON.parse(errText);
                if (errJson.detail) userMsg = errJson.detail;
            } catch (_) { }
            throw new Error(userMsg);
        }

        const data = await response.json();

        // 4. Clear scanning notification
        await browser.notifications.clear(scanningId);

        // 5. Show result notification
        const percentage = Math.round((data.fake_probability ?? data.probability ?? 0) * 100);
        const verdict = (data.verdict ?? "UNKNOWN").toUpperCase();
        const emoji = getEmoji(verdict);

        await browser.notifications.create({
            type: "basic",
            iconUrl: "icon.png",
            title: `${emoji} DeepGuard: ${percentage}% ${verdict}`,
            message: data.explanation ?? "No explanation provided.",
        });

    } catch (err) {
        await browser.notifications.clear(scanningId);

        await browser.notifications.create({
            type: "basic",
            iconUrl: "icon.png",
            title: "❌ DeepGuard: Error",
            message: `Failed to analyse media: ${err.message}`,
        });
    }
});
