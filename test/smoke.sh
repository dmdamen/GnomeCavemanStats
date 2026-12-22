# Smoke scenario for test/headless-shell.sh: prints what the extension renders.
echo "state:  $(gnome-extensions info "$UUID" | grep -i state)"
echo "label:  $(ev "$A._label.text")"
ev "$A.menu.open()" >/dev/null; sleep 1
echo "rows:   $(ev "$A._rows.filter(r => r.visible).map(r => r._title.text + \" \" + r._value.text + \" | \" + r._detail.text).join(\"; \")")"
echo "scale:  $(ev "$A._scale.visible ? $A._scale.label.text : \"(none)\"")"
echo "status: $(ev "$A._status.visible ? $A._status.label.text : \"(none)\"")"
echo "footer: $(ev "$A._footer.label.text")"
WAYLAND_DISPLAY=wayland-0 gnome-extensions prefs "$UUID" || echo "prefs: failed to open"; sleep 3
echo "prefs window: $(ev "global.get_window_actors().map(a => a.meta_window.get_title()).filter(t => t).join(\", \")")"
gnome-extensions disable "$UUID"; sleep 1
echo "after disable: $(ev "String(Main.panel.statusArea[\"$UUID\"])")"
kill $SHELL_PID 2>/dev/null; wait $SHELL_PID 2>/dev/null || true
echo "--- extension-related log lines ---"
grep -B3 -A12 -iE "caveman-stats|JS ERROR" /tmp/shell.log | grep -vE "dbus-daemon|dbusmock" || echo "(none)"
