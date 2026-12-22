// Validates `caveman stats --json` output and sums it into display periods.
import {StatsFormatError} from './errors.js';
import {savedRatio} from './format.js';

const SCHEMA = 'caveman.stats.v1';
const DAY_MS = 86400e3;
// A day with fewer requests can save an unrepresentative share of its tokens.
const BEST_DAY_MIN_REQUESTS = 20;

function count(row, key) {
    const v = row[key];
    if (!Number.isFinite(v))
        throw new StatsFormatError(`${key} is not a number`);
    return v;
}

function usd(row) {
    const parts = [row.api_savings_usd, row.api_equivalent_savings_usd].filter(v => typeof v === 'number');
    return parts.length ? parts.reduce((a, b) => a + b, 0) : null;
}

function period(rows) {
    let requests = 0, savedTokens = 0, beforeTokens = 0, savedUsd = null;
    for (const r of rows) {
        requests += count(r, 'requests');
        savedTokens += count(r, 'saved_tokens');
        beforeTokens += count(r, 'before_tokens');
        const u = usd(r);
        if (u !== null)
            savedUsd = (savedUsd ?? 0) + u;
    }
    return {requests, savedTokens, beforeTokens, savedUsd};
}

// Highest share of tokens saved on one busy enough day; null when no such day saved anything.
function bestDayRatio(rows) {
    const best = Math.max(0, ...rows
        .map(r => period([r]))
        .filter(p => p.requests >= BEST_DAY_MIN_REQUESTS)
        .map(savedRatio));
    return best > 0 ? best : null;
}

// caveman buckets days in UTC.
const utcDay = date => date.toISOString().slice(0, 10);

export function normalizeStats(json, now) {
    if (typeof json !== 'object' || json === null)
        throw new StatsFormatError('not a JSON object');
    if (json.schema !== SCHEMA)
        throw new StatsFormatError(`unsupported schema ${json.schema}`);
    if (typeof json.totals !== 'object' || json.totals === null || !Array.isArray(json.daily))
        throw new StatsFormatError('missing totals or daily');

    const today = utcDay(now);
    const weekStart = utcDay(new Date(now.getTime() - 6 * DAY_MS));
    return {
        today: period(json.daily.filter(r => r.day === today)),
        week: period(json.daily.filter(r => r.day >= weekStart && r.day <= today)),
        month: period([json.totals]),
        bestDayRatio: bestDayRatio(json.daily),
        generatedAt: json.generated_at ? new Date(json.generated_at) : null,
    };
}
