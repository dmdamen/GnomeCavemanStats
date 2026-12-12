#!/usr/bin/env bash
# Runs inside the gnome-ext-caveman-stats-shell container: starts a headless GNOME Shell with the
# extension enabled (CLI replaced by test/fixtures/fake-caveman), then sources the scenario
# script given as $1 with $UUID, $EXT, $A (the panel button) and ev (Shell.Eval) available.
set -euo pipefail
export UUID=gnome-caveman-stats@dmdamen.github.io
export HOME=/tmp/home XDG_RUNTIME_DIR=/tmp/xdg
export EXT="$HOME/.local/share/gnome-shell/extensions/$UUID"

if [ -z "${IN_SESSION:-}" ]; then
  mkdir -p "$HOME" && mkdir -m 700 -p "$XDG_RUNTIME_DIR"
  mkdir -p "$EXT"
  cp -r /src/metadata.json /src/extension.js /src/prefs.js /src/stylesheet.css /src/lib /src/icons /src/schemas "$EXT/"
  glib-compile-schemas "$EXT/schemas"

  mkdir -p /run/dbus && dbus-daemon --system --fork
  # Fake logind: gnome-shell refuses to start without it.
  python3 -m dbusmock --template logind --system >/tmp/logind.log 2>&1 &
  sleep 1
  IN_SESSION=1 exec dbus-run-session -- "$0" "$@"
fi

gsettings set org.gnome.shell enabled-extensions "[\"$UUID\"]"
gsettings set org.gnome.shell disable-extension-version-validation true
gsettings --schemadir "$EXT/schemas" set org.gnome.shell.extensions.caveman-stats caveman-path /src/test/fixtures/fake-caveman
gnome-shell --headless --wayland --no-x11 --virtual-monitor 1280x800 --unsafe-mode >/tmp/shell.log 2>&1 &
SHELL_PID=$!
ev() { gdbus call --session --dest org.gnome.Shell --object-path /org/gnome/Shell --method org.gnome.Shell.Eval "$1"; }
for i in $(seq 60); do
  kill -0 $SHELL_PID 2>/dev/null || { echo "gnome-shell died:"; tail -30 /tmp/shell.log; exit 1; }
  ev "1" >/dev/null 2>&1 && break; sleep 0.5
done
sleep "${SMOKE_WAIT:-4}"
A="Main.panel.statusArea[\"$UUID\"]"

source "$1"

{ kill $SHELL_PID; wait $SHELL_PID; } 2>/dev/null || true
