async function parseFullLeaderboardResult(text, game) {
    const GAME_CONFIG = {
        crossclimb: {
            labelRegex: /Crossclimb\s+#(\d+)/i,
            scoreRegex: /^\d{1,2}:\d{2}$/,
            metric: "time"
        },
        pinpoint: {
            labelRegex: /Pinpoint\s+#(\d+)/i,
            scoreRegex: /^\d+$/,
            metric: "tries"
        },
        queens: {
            labelRegex: /Queens\s+#(\d+)/i,
            scoreRegex: /^\d{1,2}:\d{2}$/,
            metric: "time"
        },
        tango: {
            labelRegex: /Tango\s+#(\d+)/i,
            scoreRegex: /^\d{1,2}:\d{2}$/,
            metric: "time"
        },
        zip: {
            labelRegex: /Zip\s+#(\d+)/i,
            scoreRegex: /^\d{1,2}:\d{2}$/,
            metric: "time"
        },
        "mini-sudoku": {
            labelRegex: /Mini Sudoku\s+#(\d+)/i,
            scoreRegex: /^\d{1,2}:\d{2}$/,
            metric: "time"
        }
    };

    const config = GAME_CONFIG[game];

    if (!config) {
        return parseGenericFallback(text, game);
    }

    function sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    function normalizeLines(sourceText) {
        return sourceText
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean);
    }

    function countScoreLines(lines) {
        let scoreCount = 0;

        for (const line of lines) {
            if (isScore(line)) {
                scoreCount += 1;
            }
        }

        return scoreCount;
    }

    function hasYouEntry(lines) {
        return lines.some((line) => line.toLowerCase() === "you");
    }

    function hasExpandedLeaderboard(previousLines, nextLines) {
        const lineGrowth = nextLines.length - previousLines.length;
        const scoreGrowth = countScoreLines(nextLines) - countScoreLines(previousLines);

        if (!hasYouEntry(previousLines) && hasYouEntry(nextLines)) {
            return true;
        }

        if (scoreGrowth >= 2) {
            return true;
        }

        return lineGrowth >= 8;
    }

    async function waitForExpandedLeaderboard(initialText) {
        const initialLines = normalizeLines(initialText);
        const deadline = Date.now() + 2500;
        let latestText = initialText;

        while (Date.now() < deadline) {
            await sleep(75);

            latestText = document.body?.innerText || "";
            const nextLines = normalizeLines(latestText);

            if (
                latestText !== initialText &&
                hasExpandedLeaderboard(initialLines, nextLines)
            ) {
                return latestText;
            }
        }

        return latestText;
    }

    function findLeaderboardButton() {
        const clickableElements = Array.from(
            document.querySelectorAll('button, a, [role="button"]')
        );

        const exactAriaMatch = clickableElements.find((element) => {
            const ariaLabel = element.getAttribute("aria-label") || "";
            return ariaLabel.trim().toLowerCase() === "see full leaderboard";
        });

        if (exactAriaMatch) {
            return exactAriaMatch;
        }

        const fuzzyAriaMatch = clickableElements.find((element) => {
            const ariaLabel = element.getAttribute("aria-label") || "";
            return ariaLabel.toLowerCase().includes("leaderboard");
        });

        if (fuzzyAriaMatch) {
            return fuzzyAriaMatch;
        }

        return clickableElements.find((element) => {
            const visibleText = element.textContent?.trim().toLowerCase() || "";
            return visibleText.includes("see full leaderboard") || visibleText.includes("leaderboard");
        });
    }

    function isScore(value) {
        return config.scoreRegex.test(value || "");
    }

    function isSkippableLine(value) {
        const line = (value || "").trim();

        if (!line) {
            return true;
        }

        return (
            /^settings$/i.test(line) ||
            /^puzzle no\./i.test(line) ||
            /leaderboard/i.test(line) ||
            /outplayed/i.test(line) ||
            /streak/i.test(line) ||
            /^see more$/i.test(line) ||
            /^boop to play/i.test(line) ||
            /🤪\s*boop/i.test(line) ||
            /flawless/i.test(line) ||
            /^-:--$/.test(line) ||
            /^–$/.test(line) ||
            /^\d+$/.test(line)
        );
    }

    function looksLikePlayerName(lines, index) {
        const line = lines[index];
        if (!line || isSkippableLine(line) || isScore(line) || line.toLowerCase() === "you") {
            return false;
        }

        for (let offset = 1; offset <= 3; offset += 1) {
            const nextLine = lines[index + offset];
            if (!nextLine) {
                break;
            }

            if (isScore(nextLine) || /^-:--$/.test(nextLine) || /^–$/.test(nextLine)) {
                return true;
            }

            if (/flawless/i.test(nextLine) || /🤪\s*boop/i.test(nextLine)) {
                continue;
            }

            if (/outplayed/i.test(nextLine)) {
                continue;
            }
        }

        return false;
    }

    const globalLabelMatch = text.match(config.labelRegex);
    const globalLabel = globalLabelMatch ? globalLabelMatch[1] : null;

    const leaderboardButton = findLeaderboardButton();

    if (!leaderboardButton) {
        return buildBaseResult(game, {
            status: "not_found",
            rank: null,
            score: null,
            rawText: text.slice(0, 1500),
            meta: {
                globalLabel,
                debug: "Leaderboard button not found"
            }
        });
    }

    leaderboardButton.click();
    const updatedText = await waitForExpandedLeaderboard(text);
    const lines = normalizeLines(updatedText);

    const youIndex = lines.findIndex((line) => line.toLowerCase() === "you");
    let rank = null;
    let score = null;

    if (youIndex !== -1) {
        let playerCountBeforeYou = 0;

        for (let i = 0; i < youIndex; i += 1) {
            if (looksLikePlayerName(lines, i)) {
                playerCountBeforeYou += 1;
            }
        }

        rank = playerCountBeforeYou + 1;

        for (let i = youIndex + 1; i < Math.min(lines.length, youIndex + 8); i += 1) {
            if (isScore(lines[i])) {
                score = lines[i];
                break;
            }
        }
    }

    if (rank || score || globalLabel) {
        return buildBaseResult(game, {
            status: "success",
            rank,
            score,
            rawText: updatedText.slice(0, 1500),
            meta: {
                globalLabel,
                metric: config.metric
            }
        });
    }

    return buildBaseResult(game, {
        status: "not_found",
        rank: null,
        score: null,
        rawText: updatedText.slice(0, 1500),
        meta: {
            globalLabel,
            metric: config.metric,
            debug: "Could not parse leaderboard result"
        }
    });
}
