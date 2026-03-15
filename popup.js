const GAME_META = {
    crossclimb: {
        emoji: "🪜",
        label: "Crossclimb"
    },
    pinpoint: {
        emoji: "🎯",
        label: "Pinpoint"
    },
    queens: {
        emoji: "👑",
        label: "Queens"
    },
    tango: {
        emoji: "🧩",
        label: "Tango"
    },
    zip: {
        emoji: "⚡",
        label: "Zip"
    },
    "mini-sudoku": {
        emoji: "🔢",
        label: "Mini Sudoku"
    }
};

const getRankingsButton = document.getElementById("get-rankings-btn");
const resultsContainer = document.getElementById("results-container");
const resultsLoading = document.getElementById("results-loading");

function getGameMeta(game) {
    return GAME_META[game] || {
        emoji: "🎮",
        label: game
    };
}

function setLoading(isLoading) {
    getRankingsButton.disabled = isLoading;
    getRankingsButton.textContent = isLoading ? "Fetching..." : "Get Rankings";
    resultsLoading.classList.toggle("hidden", !isLoading);
    resultsContainer.classList.toggle("hidden", isLoading);
}

function clearResults() {
    resultsContainer.textContent = "";
}

function renderPlaceholder(message, className = "placeholder") {
    clearResults();

    const placeholder = document.createElement("p");
    placeholder.className = className;
    placeholder.textContent = message;

    resultsContainer.appendChild(placeholder);
}

function formatScore(result) {
    if (!result?.score) {
        return null;
    }

    if (result.meta?.metric === "tries") {
        return `${result.score} tries`;
    }

    return `Score ${result.score}`;
}

function formatResultStatus(result) {
    if (result.status === "success") {
        const parts = [];

        if (result.meta?.globalLabel) {
            parts.push(`Puzzle #${result.meta.globalLabel}`);
        }

        if (result.rank) {
            parts.push(`Rank #${result.rank}`);
        }

        const formattedScore = formatScore(result);

        if (formattedScore) {
            parts.push(formattedScore);
        }

        return parts.join(" · ") || "Leaderboard result found";
    }

    if (result.status === "not_played") {
        return "No result for today yet.";
    }

    if (result.status === "error") {
        return result.error || "Failed to fetch result.";
    }

    return "Leaderboard result not found.";
}

function createResultRow(result) {
    const row = document.createElement("article");
    row.className = `result-row result-row--${result.status || "not_found"}`;

    const main = document.createElement("span");
    main.className = "result-row__main";

    const gameMeta = getGameMeta(result.game);

    const emoji = document.createElement("span");
    emoji.className = "result-row__emoji";
    emoji.textContent = gameMeta.emoji;

    const label = document.createElement("span");
    label.className = "result-row__label";
    label.textContent = gameMeta.label;

    const status = document.createElement("span");
    status.className = "result-row__status";
    status.textContent = formatResultStatus(result);

    main.append(emoji, label);
    row.append(main, status);

    return row;
}

function renderResults(results) {
    if (!Array.isArray(results) || results.length === 0) {
        renderPlaceholder("No results returned.");
        return;
    }

    clearResults();

    for (const result of results) {
        resultsContainer.appendChild(createResultRow(result));
    }
}

function getRankings() {
    return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ type: "GET_RANKINGS" }, (response) => {
            if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
                return;
            }

            resolve(response);
        });
    });
}

async function handleGetRankingsClick() {
    setLoading(true);
    clearResults();

    try {
        const response = await getRankings();

        if (!response?.ok) {
            throw new Error(response?.error || "Unknown background error");
        }

        renderResults(response.results);
    } catch (error) {
        renderPlaceholder(
            error instanceof Error ? error.message : "Failed to fetch rankings.",
            "status"
        );
    } finally {
        setLoading(false);
    }
}

getRankingsButton.addEventListener("click", handleGetRankingsClick);
