import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {describe, it, expect} from './harness.js';
import {normalizeStats} from '../lib/stats.js';
import {StatsFormatError} from '../lib/errors.js';

const dir = GLib.path_get_dirname(GLib.filename_from_uri(import.meta.url)[0]);
const fixture = () => JSON.parse(new TextDecoder().decode(
    Gio.File.new_for_path(`${dir}/fixtures/stats.json`).load_contents(null)[1]));

const day = (d, saved, before, usd = null, apiUsd = null, requests = 1) => ({
    day: d, requests, before_tokens: before, after_tokens: before - saved, saved_tokens: saved,
    api_savings_usd: apiUsd, api_equivalent_savings_usd: usd,
});

const now = new Date('2026-12-12T10:40:00Z');

describe('normalizeStats', () => {
    it('reads the real caveman stats output', () => {
        const s = normalizeStats(fixture(), now);
        expect(s.today).toEqual({requests: 81, savedTokens: 362462, beforeTokens: 2434603, savedUsd: 0.2829342056});
        expect(s.week).toEqual(s.today);
        expect(s.month).toEqual(s.today);
        expect(s.generatedAt).toEqual(new Date('2026-12-12T10:33:46Z'));
    });

    it('splits daily rows into today and the last 7 UTC days', () => {
        const json = fixture();
        json.daily = [
            day('2026-12-12', 10, 100, 0.5),
            day('2026-12-06', 20, 200, null, 1),
            day('2026-12-05', 40, 400, 2),
        ];
        const s = normalizeStats(json, now);
        expect(s.today).toEqual({requests: 1, savedTokens: 10, beforeTokens: 100, savedUsd: 0.5});
        expect(s.week).toEqual({requests: 2, savedTokens: 30, beforeTokens: 300, savedUsd: 1.5});
    });

    it('reports zero for a period without activity', () => {
        const json = fixture();
        json.daily = [day('2026-12-01', 10, 100)];
        const s = normalizeStats(json, now);
        expect(s.today).toEqual({requests: 0, savedTokens: 0, beforeTokens: 0, savedUsd: null});
    });

    it('finds the best day among days with at least 20 requests', () => {
        const json = fixture();
        json.daily = [
            day('2026-12-12', 10, 100, null, null, 50),
            day('2026-12-02', 20, 100, null, null, 20),
            day('2026-12-01', 90, 100, null, null, 19),
        ];
        expect(normalizeStats(json, now).bestDayRatio).toBe(0.2);
    });

    it('has no best day when no busy day saved anything', () => {
        const json = fixture();
        json.daily = [day('2026-12-12', 0, 100, null, null, 50), day('2026-12-11', 90, 100)];
        expect(normalizeStats(json, now).bestDayRatio).toBeNull();
    });

    it('adds API and subscription-equivalent savings', () => {
        const json = fixture();
        json.totals.api_savings_usd = 1;
        json.totals.api_equivalent_savings_usd = 0.25;
        expect(normalizeStats(json, now).month.savedUsd).toBe(1.25);
    });

    it('leaves rows dated after today out of the week', () => {
        const json = fixture();
        json.daily = [day('2026-12-12', 10, 100), day('2026-12-13', 20, 200)];
        expect(normalizeStats(json, now).week.savedTokens).toBe(10);
    });

    it('names what is wrong', () => {
        const message = json => {
            try {
                normalizeStats(json, now);
            } catch (e) {
                return e.userMessage;
            }
            return null;
        };
        const prefix = 'Unexpected caveman stats output: ';
        expect(message('text')).toBe(`${prefix}not a JSON object`);
        expect(message({...fixture(), schema: 'caveman.stats.v2'})).toBe(`${prefix}unsupported schema caveman.stats.v2`);
        expect(message({...fixture(), totals: null})).toBe(`${prefix}missing totals or daily`);
        const json = fixture();
        json.totals.requests = NaN;
        expect(message(json)).toBe(`${prefix}requests is not a number`);
    });

    it('rejects an unknown schema', () => {
        const json = fixture();
        json.schema = 'caveman.stats.v2';
        expect(() => normalizeStats(json, now)).toThrow(StatsFormatError);
    });

    it('rejects missing totals or daily rows', () => {
        for (const key of ['totals', 'daily']) {
            const json = fixture();
            delete json[key];
            expect(() => normalizeStats(json, now)).toThrow(StatsFormatError);
        }
    });

    it('rejects non-numeric token counts', () => {
        const json = fixture();
        json.totals.saved_tokens = 'lots';
        expect(() => normalizeStats(json, now)).toThrow(StatsFormatError);
    });

    it('rejects a non-object document', () => {
        expect(() => normalizeStats(null, now)).toThrow(StatsFormatError);
    });

    it('tolerates a missing generated_at', () => {
        const json = fixture();
        delete json.generated_at;
        expect(normalizeStats(json, now).generatedAt).toBeNull();
    });
});
