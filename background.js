console.log("Background service worker loaded");

const SUPPORTED_GAMES = [
    "crossclimb",
    "pinpoint",
    "queens",
    "tango",
    "zip",
    "mini-sudoku"
];

function buildResultsUrl(game) {
    return `https://www.linkedin.com/games/${game}/results/`;
}

async function createReusableBackgroundTab(initialGame) {
    const createdTab = await chrome.tabs.create({
        url: buildResultsUrl(initialGame),
        active: false
    });

    if (!createdTab.id) {
        throw new Error(`Failed to create reusable tab for ${initialGame}`);
    }

    await waitForTabToFinishLoading(createdTab.id);

    return createdTab.id;
}

async function waitForTabToFinishLoading(tabId) {
    const existingTab = await chrome.tabs.get(tabId);

    if (existingTab.status === "complete") {
        return existingTab;
    }

    return new Promise((resolve) => {
        const listener = (updatedTabId, changeInfo, tab) => {
            if (updatedTabId === tabId && changeInfo.status === "complete") {
                chrome.tabs.onUpdated.removeListener(listener);
                resolve(tab);
            }
        };

        chrome.tabs.onUpdated.addListener(listener);
    });
}

async function navigateTabToGame(tabId, game) {
    await chrome.tabs.update(tabId, {
        url: buildResultsUrl(game),
        active: false
    });

    await waitForTabToFinishLoading(tabId);
}

async function injectContentScript(tabId) {
    const results = await chrome.scripting.executeScript({
        target: { tabId },
        files: [
            "parsers/generic.js",
            "parsers/fullLeaderboardParsing.js",
            "content.js"
        ]
    });

    const contentScriptResult = results?.[0]?.result;

    if (!contentScriptResult) {
        throw new Error("Content script returned no result");
    }

    return contentScriptResult;
}

async function processSingleGame(tabId, game, shouldNavigate = true) {
    try {
        if (shouldNavigate) {
            await navigateTabToGame(tabId, game);
        }

        return await injectContentScript(tabId);
    } catch (error) {
        return {
            game,
            status: "error",
            rank: null,
            score: null,
            rawText: "",
            meta: {},
            error: error instanceof Error ? error.message : String(error)
        };
    }
}

async function handleGetRankings() {
    const results = [];
    let reusableTabId = null;

    try {
        const [initialGame, ...remainingGames] = SUPPORTED_GAMES;

        reusableTabId = await createReusableBackgroundTab(initialGame);
        results.push(await processSingleGame(reusableTabId, initialGame, false));

        for (const game of remainingGames) {
            const result = await processSingleGame(reusableTabId, game);
            results.push(result);
        }

        return {
            ok: true,
            results
        };
    } finally {
        if (reusableTabId) {
            try {
                await chrome.tabs.remove(reusableTabId);
            } catch (closeError) {
                console.warn("Failed to close reusable background tab:", closeError);
            }
        }
    }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log("Background received message:", message);

    if (message?.type === "GET_RANKINGS") {
        handleGetRankings()
            .then((response) => sendResponse(response))
            .catch((error) => {
                console.error("handleGetRankings failed:", error);
                sendResponse({
                    ok: false,
                    error: error.message || "Unknown background error"
                });
            });

        return true;
    }
});
