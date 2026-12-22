import {describe, it, expect} from './harness.js';
import {formatTokens, formatUsd, savedRatio, formatPercent, formatAge} from '../lib/format.js';

describe('formatTokens', () => {
    it('keeps small numbers exact', () => {
        expect(formatTokens(0)).toBe('0');
        expect(formatTokens(999)).toBe('999');
    });

    it('uses k with one decimal below 10k', () => {
        expect(formatTokens(1000)).toBe('1k');
        expect(formatTokens(1234)).toBe('1.2k');
        expect(formatTokens(9949)).toBe('9.9k');
    });

    it('drops decimals from 10k', () => {
        expect(formatTokens(362462)).toBe('362k');
    });

    it('switches to M and B', () => {
        expect(formatTokens(2434603)).toBe('2.4M');
        expect(formatTokens(25e6)).toBe('25M');
        expect(formatTokens(3.21e9)).toBe('3.2B');
    });

    it('rounds up into the next unit', () => {
        expect(formatTokens(999_600)).toBe('1M');
        expect(formatTokens(999.96e9)).toBe('1000B');
    });
});

describe('formatUsd', () => {
    it('shows cents', () => {
        expect(formatUsd(0.2829)).toBe('$0.28');
        expect(formatUsd(12)).toBe('$12.00');
    });

    it('shows a lower bound for tiny amounts', () => {
        expect(formatUsd(0.004)).toBe('<$0.01');
        expect(formatUsd(0.005)).toBe('$0.01');
    });

    it('returns null when unpriced', () => {
        expect(formatUsd(null)).toBeNull();
    });
});

describe('formatPercent', () => {
    it('rounds to whole percents', () => {
        expect(formatPercent(0.1489)).toBe('15%');
    });
});

describe('savedRatio', () => {
    it('is saved divided by the uncompressed size', () => {
        expect(savedRatio({savedTokens: 25, beforeTokens: 100})).toBe(0.25);
    });

    it('is null without traffic', () => {
        expect(savedRatio({savedTokens: 0, beforeTokens: 0})).toBeNull();
    });
});

describe('formatAge', () => {
    it('describes how long ago something happened', () => {
        expect(formatAge(30e3)).toBe('just now');
        expect(formatAge(5 * 60e3)).toBe('5m ago');
        expect(formatAge(3 * 3600e3 + 60e3)).toBe('3h ago');
        expect(formatAge(2 * 86400e3)).toBe('2d ago');
    });

    it('switches unit exactly at a minute, an hour and a day', () => {
        expect(formatAge(60e3)).toBe('1m ago');
        expect(formatAge(3600e3)).toBe('1h ago');
        expect(formatAge(86400e3)).toBe('1d ago');
    });
});
