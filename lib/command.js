// Locates the caveman CLI and runs it, returning parsed JSON from stdout.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {CavemanNotFoundError, CommandFailedError, StatsFormatError} from './errors.js';

Gio._promisify(Gio.Subprocess.prototype, 'communicate_utf8_async');

export function resolveCavemanPath(configured, {home = GLib.get_home_dir(), which = GLib.find_program_in_path} = {}) {
    if (configured)
        return configured.replace(/^~(?=\/)/, home);
    // GNOME Shell's PATH rarely includes the installer's bin dir, hence the fallback.
    return which('caveman') ?? `${home}/.caveman/cli/bin/caveman`;
}

export async function runJson(argv, cancellable) {
    let proc;
    try {
        proc = Gio.Subprocess.new(argv, Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);
    } catch (e) {
        if (e instanceof GLib.Error && e.matches(GLib.spawn_error_quark(), GLib.SpawnError.NOENT))
            throw new CavemanNotFoundError(argv[0]);
        throw e;
    }

    let stdout, stderr;
    try {
        [stdout, stderr] = await proc.communicate_utf8_async(null, cancellable);
    } catch (e) {
        proc.force_exit();
        throw e;
    }

    if (!proc.get_successful()) {
        const detail = stderr.trim().split('\n')[0] || `exit status ${proc.get_exit_status()}`;
        throw new CommandFailedError(detail);
    }
    try {
        return JSON.parse(stdout);
    } catch (e) {
        throw new StatsFormatError(e.message);
    }
}
