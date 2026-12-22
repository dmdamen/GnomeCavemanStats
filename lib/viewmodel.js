// Turns poller state into display-ready data for the panel and dropdown.
import {formatTokens, formatUsd, formatPercent, savedRatio, formatAge} from './format.js';

const PERIODS = [['today', 'Today'], ['week', 'Last 7 days'], ['month', 'Last 30 days']];

// The savings ratio at which a bar is full: 100% is out of reach, the best day is not.
function barScale(data) {
    if (data.bestDayRatio !== null)
        return {ratio: data.bestDayRatio, text: `Full bar = best day (${formatPercent(data.bestDayRatio)})`};
    const ratio = Math.max(0, ...PERIODS.map(([key]) => savedRatio(data[key])));
    return ratio > 0 ? {ratio, text: `Full bar = highest shown (${formatPercent(ratio)})`} : null;
}

function row(label, p, scale) {
    const ratio = savedRatio(p);
    const usd = formatUsd(p.savedUsd);
    const requests = `${p.requests} request${p.requests === 1 ? '' : 's'}`;
    return {
        label,
        valueText: ratio === null ? 'No traffic' : `${formatTokens(p.savedTokens)} saved (${formatPercent(ratio)})`,
        detailText: usd ? `${requests} · ≈${usd} saved` : requests,
        // Capped: a day too quiet to count as the best day can still beat it.
        fraction: scale ? Math.min(1, Math.max(0, ratio / scale.ratio)) : 0,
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
    const scale = state.data ? barScale(state.data) : null;
    return {
        panel: {
            text: today ? `${formatTokens(today.savedTokens)}${stale ? '?' : ''}` : '—',
            stale: Boolean(today) && stale,
        },
        rows: state.data ? PERIODS.map(([key, label]) => row(label, state.data[key], scale)) : [],
        scale: scale?.text ?? null,
        status: status(state),
        footer: state.updatedAt ? `Updated ${formatAge(now - state.updatedAt)}` : 'Not updated yet',
    };
}
