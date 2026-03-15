(() => {
    console.log("Content script injected");

    function getCurrentGameFromUrl() {
        return window.location.pathname.split("/")[2] || "unknown";
    }

    async function parseGameResult(game, text) {
        return await parseFullLeaderboardResult(text, game);
    }

    return (async () => {
        try {
            const game = getCurrentGameFromUrl();
            const pageText = document.body?.innerText || "";

            return await parseGameResult(game, pageText);
        } catch (error) {
            return buildBaseResult(getCurrentGameFromUrl(), {
                status: "error",
                error: error instanceof Error ? error.message : String(error)
            });
        }
    })();
})();