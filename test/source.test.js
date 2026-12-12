import GLib from 'gi://GLib';
import {describe, it, expect} from './harness.js';
import {makeFetcher} from '../lib/source.js';

const fake = `${GLib.path_get_dirname(GLib.filename_from_uri(import.meta.url)[0])}/fixtures/fake-caveman`;

describe('makeFetcher', () => {
    it('runs caveman stats for 30 days and normalizes the result', async () => {
        const calls = [];
        const fetch = makeFetcher({
            cavemanPath: () => '/bin/caveman',
            run: (argv, c) => {
                calls.push({argv, c});
                return Promise.resolve({schema: 'caveman.stats.v1', daily: [],
                    totals: {requests: 0, saved_tokens: 0, before_tokens: 0}});
            },
            now: () => new Date('2026-12-12T10:00:00Z'),
        });
        const s = await fetch('cancellable');
        expect(calls).toEqual([{argv: ['/bin/caveman', 'stats', '--json', '--days', '30'], c: 'cancellable'}]);
        expect(s.month).toEqual({requests: 0, savedTokens: 0, beforeTokens: 0, savedUsd: null});
    });

    it('defaults to running the real command', async () => {
        const s = await makeFetcher({cavemanPath: () => fake})(null);
        expect(s.month.savedTokens).toBe(362462);
    });
});
