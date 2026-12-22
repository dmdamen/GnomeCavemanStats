// Pure formatting helpers (no Shell imports, unit tested).

const UNITS = [[1e9, 'B'], [1e6, 'M'], [1e3, 'k']];

export function formatTokens(n) {
    for (const [i, [size, suffix]] of UNITS.entries()) {
        const v = n / size;
        if (v < 1)
            continue;
        // Stryker disable next-line EqualityOperator: at v = 10 both branches give "10"
        const text = v < 10 ? (Math.round(v * 10) / 10).toString() : Math.round(v).toString();
        // 999.6k rounds to "1000k": promote to the next unit instead.
        if (text === '1000' && i > 0)
            return `1${UNITS[i - 1][1]}`;
        return `${text}${suffix}`;
    }
    return String(n);
}

export function formatUsd(usd) {
    if (usd === null)
        return null;
    return usd < 0.005 ? '<$0.01' : `$${usd.toFixed(2)}`;
}

export function savedRatio({savedTokens, beforeTokens}) {
    return beforeTokens > 0 ? savedTokens / beforeTokens : null;
}

export function formatPercent(ratio) {
    return `${Math.round(100 * ratio)}%`;
}

export function formatAge(ms) {
    if (ms < 60e3)
        return 'just now';
    if (ms < 3600e3)
        return `${Math.floor(ms / 60e3)}m ago`;
    if (ms < 86400e3)
        return `${Math.floor(ms / 3600e3)}h ago`;
    return `${Math.floor(ms / 86400e3)}d ago`;
}
