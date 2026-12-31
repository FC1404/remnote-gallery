# Bildergalerie für RemNote

Mit **/Galerie** zeigst du die Unterdokumente einer RemNote-Zeile als Bildergalerie an. Jede Kachel zeigt das erste Bild des Dokuments und auf Wunsch seinen Titel. Halte die Maus über das Bild, um es zu vergrößern. Ein Klick öffnet das Dokument.

**FC1404 · Deutsche Oberfläche · Desktop und Web**
[English guide](#english-guide) · [Quellcode](https://github.com/FC1404/remnote-gallery)

## Neu in Version 1.0.5

- **Standardansicht:** Lege in den Plugin-Einstellungen fest, ob bei neuen Galerien die ursprüngliche Dokumentenzeile, die Dokumententitel und die Hover-Vorschau angezeigt werden. Du kannst neue Galerien auch ausgeblendet oder gesperrt erstellen und als Bilddarstellung **Einpassen**, **Ausfüllen** oder **Dehnen** wählen. Jede Galerie übernimmt diese Einstellungen beim Einfügen und lässt sich anschließend individuell konfigurieren.
- **Automatische Trennlinien:** Aktiviere **Trennlinie oberhalb neuer Galerien**, **Trennlinie unterhalb neuer Galerien** oder beide Optionen. Das Plugin erzeugt echte RemNote-Trennlinien wie bei `---` als separate Nachbarzeilen. Bereits vorhandene Trennlinien an der jeweiligen Position werden berücksichtigt.
- **Kompakter Löschdialog:** Die Bestätigung zum Löschen passt sich dem Inhalt an. Abbrechen und Löschen stehen mit einem kleinen Abstand unter dem Bestätigungstext.

Bestehende Galerien behalten ihre individuellen Einstellungen.

## Neu in Version 1.0.4

- **Kacheln sortieren:** Ziehe eine Kachel auf die linke oder rechte Hälfte einer anderen Kachel. Die schmale Linie zeigt, ob sie davor oder danach eingefügt wird. Jede Galerie speichert ihre Kachelreihenfolge. Die Reihenfolge in den RemNote-Dokumentenzeilen bleibt erhalten. Neue Kacheln werden am Ende ergänzt. Entsperre die Galerie zuerst, wenn du sie neu sortieren möchtest.
- **Standard-Galerietitel:** In den Plugin-Einstellungen kannst du den Titel für neue Galerien festlegen. Die Vorgabe ist „Galerie“. Bestehende Galerien behalten ihren Titel.
- **Direkte Titelschalter:** Bewegst du die Maus über den Galerietitel, erscheinen Stift, Auge und Schloss. Mit einem Klick blendest du die Kacheln ein oder aus und sperrst oder entsperrst die Galerie. Bei ausgeblendeter oder gesperrter Galerie bleiben die aktiven Symbole direkt neben dem Titel sichtbar.
- **Kacheldesign:** Die Titelzeile zeigt nur den Dokumententitel. Bei sichtbarer Titelzeile bleiben die unteren Bildecken eckig und die unteren Kachelecken abgerundet. Ohne Titel sind alle vier Bildecken abgerundet. Das gilt auch bei eigener CSS-Bildrundung in RemNote.

## Neu in Version 1.0.3

Beim Öffnen und Schließen der RemNote-Seitenleiste behalten die Kacheln ihre eingestellten Maße. Das gilt für **Klein**, **Mittel**, **Groß** und deine eigenen Pixelwerte. Die Standardgröße **Mittel** bleibt mit Titelzeile bei **208 × 154 Pixeln**.

Je nach Platz passen mehr oder weniger Kacheln in eine Reihe. Ist die Galerie schmaler als eine einzelne Kachel, kannst du seitlich scrollen. Bestehende Einstellungen bleiben erhalten.

## Neu in Version 1.0.2

- **Galerie ausblenden** findest du im Menü unter der Trennlinie direkt über **Galerie sperren**. Alle Kacheln verschwinden, auch **Neues Dokument**. Die Überschrift, das Reglersymbol und das **+** bleiben sichtbar.
- **Zum Einblenden** klickst du auf das durchgestrichene Auge neben der Überschrift oder wählst **Galerie einblenden** im Menü. Alle Dokumente und Bilder bleiben erhalten.
- **Zum Entsperren** klickst du auf das Schloss neben der Überschrift. Sind beide Symbole sichtbar, kannst du die Kacheln wieder einblenden und die Galerie dabei gesperrt lassen.

Die Galerie speichert Sichtbarkeit und Sperre unabhängig voneinander. Standardmäßig starten neue Galerien mit sichtbaren Kacheln. Beim Update bleiben bestehende Einstellungen erhalten. Es sind keine zusätzlichen Berechtigungen nötig.

## Erste Galerie anlegen

1. Wähle in einer eigenen leeren Zeile **/Galerie → Galerie einfügen**. Die Sichtbarkeit der ursprünglichen Zeile richtet sich nach deiner Standardansicht. Ein Klick auf die Überschrift ändert den Galerienamen. Den Starttitel legst du unter **Standard-Galerietitel** in den Plugin-Einstellungen fest.
2. Wähle **+** oder **Neues Dokument**. Trage einen Titel ein und füge bei Bedarf ein Bild über die Dateiauswahl, per Drag-and-drop oder mit **Strg+V** (Mac **⌘+V**) ein.
3. Um das Titelbild im Dokument zu ändern, ersetze das erste Bild in einer direkt untergeordneten Zeile. Alternativ kannst du **⋯ → Titelbild ändern** wählen.

## Ansicht einstellen

| Funktion | Bedienung |
| --- | --- |
| Standardansicht | In den Plugin-Einstellungen legst du die Sichtbarkeit der Dokumentenzeile, Titel und Kacheln, die Hover-Vorschau, die Sperre und die Bilddarstellung für neue Galerien fest. |
| Trennlinien | Wähle in den Plugin-Einstellungen unabhängig voneinander, ob beim Einfügen oberhalb oder unterhalb der Galerie eine native RemNote-Trennlinie erscheinen soll. |
| Zeile und Titel | Über das Reglersymbol lassen sich die ursprüngliche Zeile und die Kacheltitel einzeln einblenden. Die Titelzeile zeigt den Dokumententitel ohne Symbol. |
| Kacheln sortieren | Ziehe eine Kachel auf die linke oder rechte Hälfte einer Zielkachel. Die Einfügelinie zeigt die Zielposition. Die Reihenfolge wird pro Galerie gespeichert. |
| Kachelgröße für neue Galerien | Wähle in den Plugin-Einstellungen **Klein**, **Mittel** oder **Groß** als Startgröße. Voreingestellt ist **Mittel**. Bestehende Galerien behalten ihre Auswahl. |
| Kachelgröße | Wähle pro Galerie **Klein**, **Mittel** oder **Groß**. Mit den sechs Feldern in den Plugin-Einstellungen änderst du Breite und Höhe für alle Galerien der jeweiligen Größe. Die Höhe enthält die Titelzeile. Ohne Titel wird die Kachel 36 Pixel niedriger. |
| Maße in Pixeln | **Klein** 160 × 128, **Mittel** 208 × 154, **Groß** 320 × 218. Die Maße gelten mit Titelzeile. Gib ganze Zahlen ab 96 für die Breite und ab 80 für die Höhe ein. Ungültige Werte werden einzeln durch die jeweilige Vorgabe ersetzt. |
| Bilddarstellung | Wähle **Einpassen** für das ganze Bild, **Ausfüllen** für einen randlosen Ausschnitt oder **Dehnen** für eine Anpassung an die Kachel. Die Galerieauswahl ersetzt bisherige einzelne Darstellungsmodi. |
| Hover-Vorschau | Halte die Maus 500 ms über eine Kachel. Mit **Esc** oder durch Verlassen der Kachel schließt sich die Vorschau. Über das Reglersymbol lässt sie sich abschalten. |
| Standard für die Hover-Vorschau | In den Plugin-Einstellungen der Bildergalerie legst du die maximale Breite und Höhe der Hover-Vorschau in Pixeln fest. Vorgabe sind 600 × 400 Pixel. Änderungen gelten nur für neu erstellte Galerien. |
| Vorschaugröße | Über **Reglersymbol → Vorschaugröße** änderst du die Maße einer Galerie. **Standard** stellt die Maße vom Zeitpunkt der Erstellung wieder her. Über **⋯ → Vorschaugröße** kannst du für eine Kachel eigene Maße setzen. **Galeriegröße übernehmen** entfernt die Ausnahme. |
| Galerie ausblenden | Verbirgt alle Kacheln. Klicke auf das Auge am Galerietitel oder wähle die Option im Reglermenü. Das durchgestrichene Auge zeigt die Kacheln wieder an. Die Einstellung für die Dokumentenzeile bleibt unverändert. |
| Galerie sperren | Sperrt den Galerietitel und die Kachelsortierung und blendet die leere Kachel aus. Das **+** in der Kopfzeile bleibt verfügbar. Klicke auf das Schloss neben dem Galerietitel, um die Sperre umzuschalten. Die Sperre ist kein Zugriffsschutz. |

**Achtung beim Löschen.** Nach der Bestätigung entfernt **Dokument löschen** das ausgewählte Dokument mit allen Untereinträgen. **Galerie löschen** entfernt die gesamte zugehörige RemNote-Zeile mit allen darunterliegenden Inhalten, auch Notizen ohne Kachel. Prüfe deshalb zuerst die ursprüngliche Zeile. **Abbrechen** schließt die Rückfrage. Automatisch eingefügte Trennlinien bleiben als separate Nachbarzeilen erhalten und können direkt in RemNote entfernt werden.

## Datenschutz und Berechtigungen

- Das Plugin verwendet RemNote für Dokumente und Einstellungen. Es betreibt keinen eigenen Server und enthält keine Analyse- oder Trackingdienste. Es sendet keine Notiztexte oder Bilddateien an einen externen Verarbeitungsdienst.
- **Externe Bildquellen** können beim Anzeigen einer Kachel oder Vorschau direkt vom jeweiligen Anbieter geladen werden. Dieser kann unter anderem die IP-Adresse, den Zeitpunkt und die aufgerufene Bildadresse erhalten.
- Über das Plugin eingefügte Dateien bis 20 MiB werden im Browser als Standbild mit höchstens 1.200 Pixeln Kantenlänge verarbeitet und als eingebettete Bilddaten im Dokument gespeichert. Bewahre die Originale auf. Wer Zugriff auf das Dokument hat, kann das Bild sehen.
- Galerietitel, Kachelreihenfolge, Sichtbarkeit, Sperre, Vorschaugrößen und die beim Erstellen übernommenen Ansichtsvorgaben liegen im synchronisierten Plugin-Speicher. Spätere Änderungen der Bilddarstellung, ältere lokale Bilder und mögliche Sicherungskopien bei fehlgeschlagenen Schreibvorgängen liegen lokal. Prüfe beim Wechsel von der Entwicklungsversion, ob wichtige Bilder im Dokument vorhanden sind.
- **Lesen, Erstellen und Ändern in der gesamten Wissensdatenbank** ermöglichen den Befehl in beliebigen Zeilen sowie das Anlegen und Bearbeiten von Dokumenten und Bildzeilen. Löschrechte werden für die Powerups **bildergalerie** und **bildergalerie-dokument** angefordert. Das Plugin markiert das gewählte Dokument bei Bedarf nach Bestätigung zum Löschen.

## English guide

**Bildergalerie** displays direct child documents as image cards. The interface is in German. The plugin targets RemNote on desktop and web. Mobile support is disabled.

**New in 1.0.5** — Set the initial row visibility, document titles, hover previews, gallery visibility, gallery lock and image display in plugin settings. New galleries save these preferences when inserted, and existing galleries retain their individual settings. Independently enable native RemNote dividers above or below newly inserted galleries. Existing adjacent dividers are reused. The gallery deletion dialog also adapts its height to the confirmation content.

**New in 1.0.4** — Drag a card onto the left or right half of another card to insert it before or after the target. A thin line indicates the insertion point. Each gallery saves its card order while keeping the underlying RemNote document order intact. New cards appear at the end. Set **Standard-Galerietitel** in plugin settings to choose the title of newly inserted galleries. Hover over the gallery heading to rename it or toggle visibility and locking. Active status icons stay visible beside the heading. Card captions show only the document title, and image corners follow the title visibility even with custom image-rounding CSS.

**New in 1.0.3** — Cards keep their dimensions when you open or close the RemNote sidebar. This includes all three presets and custom sizes. The default medium card stays at **208 × 154 px** with its title visible. The number of cards per row adjusts to the available space.

**Visibility and locking** — Hover over the heading and click the eye to hide all cards, including the empty card. The heading, settings and **+** stay visible. Click the crossed-out eye to restore the cards. Click the lock next to the heading to lock or unlock the gallery. The settings menu also offers these actions. Each gallery remembers visibility and locking independently.

1. Choose **/Galerie → Galerie einfügen** on a dedicated empty line. The gallery uses your saved defaults, including optional native dividers above and below. Click the heading to rename the gallery.
2. Select **+** or **Neues Dokument**, enter a title, then choose, drop or paste an image. Click a card to open its document. The first image in a direct child line serves as the cover.
3. Use the sliders for the whole gallery or **⋯** for one card. **Bilddarstellung** offers fit, cover and stretch. Applying a gallery-wide display mode replaces individual display modes.
4. Hover for half a second to see the full image. Press **Esc** to dismiss it. The plugin settings let you set the maximum preview width and height in pixels for new galleries. They default to 600 × 400. In each gallery, use **Vorschaugröße** to change the size or **Standard** to restore the dimensions from when you created it. Card overrides persist until you select **Galeriegröße übernehmen**.
5. The gallery lock protects the heading, prevents reordering cards and hides the empty tile. The header **+** remains available. The lock does not restrict access.
6. In plugin settings, **Kachelgröße für neue Galerien** sets the initial card size for new galleries. Existing galleries keep their selection.
7. Under **Kachelgröße**, choose **Klein** (160 × 128 px), **Mittel** (default, 208 × 154 px) or **Groß** (320 × 218 px). If a single card is wider than the gallery, scroll sideways. Set custom widths and heights in the plugin settings. Changes apply to all galleries using the preset. Enter whole pixels, at least 96 wide and 80 tall. Hiding titles removes 36 px from the height.

**Deletion is recursive.** After confirmation, **Dokument löschen** removes the document and its descendants. **Galerie löschen** removes the entire gallery line and everything below it, including notes without cards. **Abbrechen** cancels. Native dividers remain separate sibling Rems and can be removed directly in RemNote.

### Privacy and permissions

The plugin uses RemNote storage, with no separate backend, analytics or third-party image processing. Externally linked images may be fetched from their hosts when displayed. Those hosts can receive the requested image URL, IP address and request time.

Images added through the plugin are processed in the browser as still images up to 1,200 pixels on the longest side and embedded in the document. Keep your originals. People with access to a shared document can see its images. Gallery titles, card order, initial view preferences, locks and hover dimensions use synced plugin storage. Later image-display adjustments, legacy covers and recovery copies after failed writes can remain local to the device.

The All scope allows reading, creating and editing Rems so the command can work on any line and manage documents and images. Delete access is requested for the two gallery Powerups. When needed, the plugin applies the document Powerup to the selected document after confirmation.

<!-- ignore-after -->

## Screenshots

![Example gallery with two documents](screenshots/gallery.png)

[Hover preview](screenshots/hover.png) · [Individual preview size](screenshots/tile.png)

### Galerie ausblenden und entsperren · Hide and unlock

![Galerie ausblenden im Einstellungsmenü](screenshots/settings.png)

![Kopfzeile mit durchgestrichenem Auge und Schloss](screenshots/hidden-locked.png)

## Build and test

Use Node.js 22 or newer and npm in a Git checkout. Packaging uses the built-in tar.exe on Windows or zip on macOS and Linux.

```sh
npm ci
npm run validate
npm run build
npx playwright install chromium
npm test
```

The build produces **PluginZip.zip** at the repository root. This is the unlisted submission package. RemNote approval is required before installation through the [plugin link](https://www.remnote.com/plugins/remnote-bildergalerie-lokal).

For local development, run `npm start` after building and select **Settings → Plugins → Build → Develop from localhost** with `http://localhost:8080`. The standalone `Vorschau.html` demo uses browser storage and sample artwork. Automated tests run in Chromium with a simulated RemNote host. Use a disposable document for integration checks in RemNote.

[Changelog](CHANGELOG.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)
