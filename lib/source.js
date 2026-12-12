// Combines the CLI runner and stats normalization into the Poller's fetch function.
import {runJson} from './command.js';
import {normalizeStats} from './stats.js';

export function makeFetcher({cavemanPath, run = runJson, now = () => new Date()}) {
    return async cancellable => {
        const json = await run([cavemanPath(), 'stats', '--json', '--days', '30'], cancellable);
        return normalizeStats(json, now());
    };
}
