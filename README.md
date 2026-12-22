# Caveman Stats

GNOME Shell extension that shows how many tokens [Caveman](https://caveman.sh) saved you.
The top bar shows today's saved tokens; the dropdown shows today, the last 7 and the last 30 days
(saved tokens, % of input, requests, ≈$ saved). A full bar equals your best day of the last 30 days
(days with fewer than 20 requests don't count).

![Top bar and dropdown](screenshots/menu.png)

![Preferences](screenshots/prefs.png)

Data comes from `caveman stats --json --days 30` (schema `caveman.stats.v1`), run every 5 minutes
(configurable) and when the menu is opened with data older than a minute. Days are UTC, like the CLI.

## Layout

- `lib/` – all logic, unit tested (command runner, stats parsing, formatting, view model, poller)
- `extension.js`, `prefs.js` – thin GNOME Shell / Adw glue, covered by the smoke test
- `test/` – gjs test harness, fixtures (`fake-caveman`, `demo-caveman`, `stats.json`) and the headless GNOME Shell
  scenarios (smoke test, screenshots)

## Development (all inside podman)

    ./dev build-image   # once
    ./dev test          # unit tests
    ./dev coverage      # tests + lcov report in coverage/html, fails below 95% line coverage
    ./dev lint          # ESLint (GNOME Shell code style)
    ./dev mutants       # mutation testing of lib/ (Stryker); --diff for changes since HEAD
    ./dev check         # lint + coverage + mutants --diff: run before every commit
    ./dev smoke         # headless GNOME Shell with the fake CLI
    ./dev screenshots   # regenerate screenshots/ from the fake CLI (runs --privileged)
    ./dev pack          # gnome-caveman-stats@dmdamen.github.io.zip

## Install from the checkout

    ln -s "$PWD" ~/.local/share/gnome-shell/extensions/gnome-caveman-stats@dmdamen.github.io
    ./dev schemas
    # log out and back in (Wayland), then:
    gnome-extensions enable gnome-caveman-stats@dmdamen.github.io

## License

GPL-2.0-only. See [LICENSE](LICENSE).
