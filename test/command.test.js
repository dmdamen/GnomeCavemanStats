import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {describe, it, expect} from './harness.js';
import {resolveCavemanPath, runJson} from '../lib/command.js';
import {CavemanNotFoundError, CommandFailedError, StatsFormatError} from '../lib/errors.js';

const fake = `${GLib.path_get_dirname(GLib.filename_from_uri(import.meta.url)[0])}/fixtures/fake-caveman`;

describe('resolveCavemanPath', () => {
    it('uses the configured path when set', () => {
        expect(resolveCavemanPath('/opt/caveman', {home: '/h', which: () => '/usr/bin/caveman'})).toBe('/opt/caveman');
    });

    it('expands ~ in the configured path', () => {
        expect(resolveCavemanPath('~/bin/caveman', {home: '/h', which: () => null})).toBe('/h/bin/caveman');
    });

    it('prefers caveman on PATH', () => {
        expect(resolveCavemanPath('', {home: '/h', which: () => '/usr/bin/caveman'})).toBe('/usr/bin/caveman');
    });

    it('only expands a leading ~/', () => {
        expect(resolveCavemanPath('~caveman', {home: '/h', which: () => null})).toBe('~caveman');
        expect(resolveCavemanPath('/x/~/caveman', {home: '/h', which: () => null})).toBe('/x/~/caveman');
    });

    it('looks for a program called caveman', () => {
        let asked = null;
        resolveCavemanPath('', {home: '/h', which: name => {
            asked = name;
            return null;
        }});
        expect(asked).toBe('caveman');
    });

    it('falls back to the default install location', () => {
        expect(resolveCavemanPath('', {home: '/h', which: () => null})).toBe('/h/.caveman/cli/bin/caveman');
    });

    it('defaults to the real environment', () => {
        expect(typeof resolveCavemanPath('')).toBe('string');
    });
});

describe('runJson', () => {
    it('parses JSON from stdout', async () => {
        expect(await runJson([fake, 'ok'], null)).toEqual({hello: 'world'});
    });

    it('reports a missing executable', async () => {
        const e = await expect(runJson(['/nonexistent/caveman'], null)).toReject(CavemanNotFoundError);
        expect(e.userMessage).toBe('caveman not found at /nonexistent/caveman. Install it or set its path in the preferences.');
    });

    it('skips leading blank stderr lines', async () => {
        const e = await expect(runJson([fake, 'blank-first'], null)).toReject(CommandFailedError);
        expect(e.userMessage).toBe('caveman failed: disk full');
    });

    it('explains unparseable output', async () => {
        const e = await expect(runJson([fake, 'garbage'], null)).toReject(StatsFormatError);
        expect(e.userMessage.startsWith('Unexpected caveman stats output: ')).toBeTruthy();
    });

    it('reports a non-zero exit with the first stderr line', async () => {
        const e = await expect(runJson([fake, 'fail'], null)).toReject(CommandFailedError);
        expect(e.userMessage).toBe('caveman failed: --days must be an integer');
    });

    it('reports a non-zero exit without stderr', async () => {
        const e = await expect(runJson([fake, 'silent-fail'], null)).toReject(CommandFailedError);
        expect(e.userMessage).toBe('caveman failed: exit status 3');
    });

    it('reports invalid JSON', async () => {
        await expect(runJson([fake, 'garbage'], null)).toReject(StatsFormatError);
    });

    it('propagates cancellation', async () => {
        const c = new Gio.Cancellable();
        const p = runJson([fake, 'slow'], c);
        c.cancel();
        const e = await expect(p).toReject(GLib.Error);
        expect(e.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED)).toBeTruthy();
    });

    it('rethrows other spawn errors', async () => {
        await expect(runJson([`${GLib.path_get_dirname(fake)}`], null)).toReject(GLib.Error);
    });
});
