import {describe, it, expect} from './harness.js';
import {buildViewModel} from '../lib/viewmodel.js';
import {CommandFailedError} from '../lib/errors.js';

const now = new Date('2026-12-12T10:40:00Z');
const period = (savedTokens, beforeTokens, requests, savedUsd) => ({savedTokens, beforeTokens, requests, savedUsd});
const data = {
    today: period(362462, 2434603, 81, 0.2829),
    week: period(1_500_000, 6_000_000, 1, null),
    month: period(0, 0, 0, null),
    bestDayRatio: 0.5,
    generatedAt: now,
};
const state = (patch = {}) => ({data, error: null, updatedAt: now, loading: false, ...patch});

describe('buildViewModel', () => {
    it("shows today's saved tokens in the panel", () => {
        expect(buildViewModel(state(), {now}).panel).toEqual({text: '362k', stale: false});
    });

    it('builds one row per period', () => {
        expect(buildViewModel(state(), {now}).rows).toEqual([
            {label: 'Today', valueText: '362k saved (15%)', detailText: '81 requests · ≈$0.28 saved', fraction: 362462 / 2434603 / 0.5},
            {label: 'Last 7 days', valueText: '1.5M saved (25%)', detailText: '1 request', fraction: 0.5},
            {label: 'Last 30 days', valueText: 'No traffic', detailText: '0 requests', fraction: 0},
        ]);
    });

    it('explains what a full bar means', () => {
        expect(buildViewModel(state(), {now}).scale).toBe('Full bar = best day (50%)');
    });

    it('caps the bar when a quiet day beats the best day', () => {
        const vm = buildViewModel(state({data: {...data, bestDayRatio: 0.2}}), {now});
        expect(vm.rows[1].fraction).toBe(1);
    });

    it('scales to the highest period shown without a best day', () => {
        const vm = buildViewModel(state({data: {...data, bestDayRatio: null}}), {now});
        expect(vm.rows[1].fraction).toBe(1);
        expect(vm.rows[0].fraction).toBe(362462 / 2434603 / 0.25);
        expect(vm.scale).toBe('Full bar = highest shown (25%)');
    });

    it('leaves the bars empty when nothing was saved', () => {
        const none = period(0, 100, 1, null);
        const nothingSaved = {...data, today: none, week: none, month: none, bestDayRatio: null};
        const vm = buildViewModel(state({data: nothingSaved}), {now});
        expect(vm.rows.map(r => r.fraction)).toEqual([0, 0, 0]);
        expect(vm.scale).toBeNull();
    });

    it('leaves the bar empty when tokens were added instead of saved', () => {
        const vm = buildViewModel(state({data: {...data, today: period(-10, 100, 1, null)}}), {now});
        expect(vm.rows[0].fraction).toBe(0);
    });

    it('shows a dash before the first result', () => {
        const vm = buildViewModel(state({data: null, updatedAt: null, loading: true}), {now});
        expect(vm.panel).toEqual({text: '—', stale: false});
        expect(vm.rows).toEqual([]);
        expect(vm.scale).toBeNull();
        expect(vm.status).toBe('Loading…');
        expect(vm.footer).toBe('Not updated yet');
    });

    it('marks old data stale and shows the error', () => {
        const vm = buildViewModel(state({error: new CommandFailedError('boom')}), {now});
        expect(vm.panel).toEqual({text: '362k?', stale: true});
        expect(vm.status).toBe('caveman failed: boom');
    });

    it('falls back to the raw message for unexpected errors', () => {
        expect(buildViewModel(state({error: new Error('x')}), {now}).status).toBe('Error: x');
    });

    it('only says loading while there is nothing to show', () => {
        expect(buildViewModel(state({data: null, updatedAt: null}), {now}).status).toBeNull();
        expect(buildViewModel(state({loading: true}), {now}).status).toBeNull();
    });

    it('has no status when all is well', () => {
        expect(buildViewModel(state(), {now}).status).toBeNull();
    });

    it('says how long ago it updated', () => {
        expect(buildViewModel(state(), {now}).footer).toBe('Updated just now');
        const later = new Date(now.getTime() + 10 * 60e3);
        expect(buildViewModel(state(), {now: later}).footer).toBe('Updated 10m ago');
    });
});
