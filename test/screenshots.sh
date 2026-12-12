# Screenshot scenario for test/headless-shell.sh: writes screenshots/menu.png and prefs.png.

# Shell.Eval returning a string: print it without the GVariant/JSON quoting.
evs() { ev "$1" | sed -E "s/^\(true, '\"(.*)\"'\)$/\1/"; }

# shot X Y W H FILE: PNG of a screen area, written by the shell; waits for it to finish.
shot() {
  ev "(() => {
    const {Gio, Shell} = imports.gi;
    const done = msg => log(\"screenshot $5: \" + msg);
    const stream = Gio.File.new_for_path(\"$5\").replace(null, false, 0, null);
    new Shell.Screenshot().screenshot_stage_to_content((o, res) => {
      try {
        const [content] = o.screenshot_stage_to_content_finish(res);
        Shell.Screenshot.composite_to_stream(content.get_texture(), $1, $2, $3, $4, 1, null, 0, 0, 1, stream, (_, r) => {
          try { Shell.Screenshot.composite_to_stream_finish(r); stream.close(null); done('ok'); } catch (e) { done(e); }
        });
      } catch (e) { done(e); }
    });
  })()" >/dev/null
  for i in $(seq 20); do
    local line; line=$(grep -F "screenshot $5: " /tmp/shell.log || true)
    [ -z "$line" ] || { [[ "$line" == *": ok" ]] && return 0; echo "$line"; exit 1; }
    sleep 0.5
  done
  echo "screenshot $5: timed out"; grep -iE "screenshot|JS ERROR" /tmp/shell.log | tail; exit 1
}

gsettings set org.gnome.desktop.interface color-scheme prefer-dark
ev "Main.overview.hide()" >/dev/null; sleep 1

# Panel button with its menu open, 16px margin, clipped to the 1280px wide monitor.
ev "$A.menu.open()" >/dev/null; sleep 1
read -r X W H < <(evs "(() => {
  const m = $A.menu.actor.get_transformed_extents();
  const x = Math.floor(Math.min($A.get_transformed_position()[0], m.origin.x)) - 16;
  const w = Math.min(Math.ceil(m.origin.x + m.size.width) + 16, 1280) - x;
  return [x, w, Math.ceil(m.origin.y + m.size.height) + 16].join(' ');
})()")
shot "$X" 0 "$W" "$H" /tmp/menu.png
ev "$A.menu.close()" >/dev/null

# Preferences with the default (empty) CLI path, moved clear of the top bar.
gsettings --schemadir "$EXT/schemas" reset org.gnome.shell.extensions.caveman-stats caveman-path
WAYLAND_DISPLAY=wayland-0 gnome-extensions prefs "$UUID"; sleep 5
PREFS='global.get_window_actors().map(a => a.meta_window).find(w => w.get_title() === "Caveman Stats")'
ev "$PREFS.move_frame(true, 320, 150)" >/dev/null; sleep 1
read -r X Y W H < <(evs "(() => { const r = $PREFS.get_frame_rect(); return [r.x, r.y, r.width, r.height].join(' '); })()")
shot "$X" "$Y" "$W" "$H" /tmp/prefs.png

mkdir -p /src/screenshots && cp /tmp/menu.png /tmp/prefs.png /src/screenshots/
echo "wrote screenshots/menu.png screenshots/prefs.png"
