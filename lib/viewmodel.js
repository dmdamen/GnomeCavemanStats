// Turns poller state into display-ready data for the panel and dropdown.
import {formatTokens, formatUsd, savedPercent, formatAge} from './format.js';

const PERIODS = [['today', 'Today'], ['week', 'Last 7 days'], ['month', 'Last 30 days']];

function row(label, p) {
    const pct = savedPercent(p);
    const usd = formatUsd(p.savedUsd);
    const requests = `${p.requests} request${p.requests === 1 ? '' : 's'}`;
    return {
        label,
        valueText: pct === null ? 'No traffic' : `${formatTokens(p.savedTokens)} saved (${pct}%)`,
        detailText: usd ? `${requests} · ≈${usd} saved` : requests,
        // Stryker disable next-line ConditionalExpression: null / 100 is 0 too; the check states intent
        fraction: pct === null ? 0 : Math.min(1, Math.max(0, pct / 100)),
    };
}

function status(state) {
    if (state.error)
        return state.error.userMessage ?? `Error: ${state.error.message}`;
    if (!state.data && state.loading)
        return 'Loading…';
    return null;
}

export function buildViewModel(state, {now}) {
    const stale = Boolean(state.error);
    const today = state.data?.today;
    return {
        panel: {
            text: today ? `${formatTokens(today.savedTokens)}${stale ? '?' : ''}` : '—',
            stale: Boolean(today) && stale,
        },
        rows: state.data ? PERIODS.map(([key, label]) => row(label, state.data[key])) : [],
        status: status(state),
        footer: state.updatedAt ? `Updated ${formatAge(now - state.updatedAt)}` : 'Not updated yet',
    };
}
