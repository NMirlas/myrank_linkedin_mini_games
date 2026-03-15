function buildBaseResult(game, overrides = {}) {
    return {
        game,
        status: "not_found",
        rank: null,
        score: null,
        rawText: "",
        meta: {},
        ...overrides
    };
}

function parseGenericFallback(text, game) {
    const trimmed = text.trim();

    if (!trimmed) {
        return buildBaseResult(game, {
            status: "not_found",
            rawText: ""
        });
    }

    const notPlayedPatterns = [
        /play(ed)? today/i,
        /come back tomorrow/i,
        /start playing/i,
        /play today's/i,
        /you haven't played/i,
        /not played/i
    ];

    const looksNotPlayed = notPlayedPatterns.some((pattern) => pattern.test(text));

    if (looksNotPlayed) {
        return buildBaseResult(game, {
            status: "not_played",
            rawText: text.slice(0, 800)
        });
    }

    return buildBaseResult(game, {
        status: "not_found",
        rawText: text.slice(0, 800)
    });
}