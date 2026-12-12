// Preferences window. Thin binding of GSettings keys to Adw widgets.
import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class CavemanStatsPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage({title: 'Caveman Stats'});
        window.add(page);

        const general = new Adw.PreferencesGroup({title: 'General'});
        page.add(general);
        const interval = new Adw.SpinRow({
            title: 'Refresh interval',
            subtitle: 'Seconds between stats checks',
            adjustment: new Gtk.Adjustment({lower: 30, upper: 3600, step_increment: 30, page_increment: 300}),
        });
        settings.bind('refresh-interval', interval, 'value', Gio.SettingsBindFlags.DEFAULT);
        general.add(interval);

        const advanced = new Adw.PreferencesGroup({title: 'Advanced'});
        page.add(advanced);
        const path = new Adw.EntryRow({title: 'caveman CLI (empty: PATH, then ~/.caveman/cli/bin/caveman)'});
        settings.bind('caveman-path', path, 'text', Gio.SettingsBindFlags.DEFAULT);
        advanced.add(path);
    }
}
