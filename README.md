# Bildergalerie für RemNote

Mit **/Galerie** verwandelst du eine Zeile in eine Galerie. Jedes direkt darunterliegende Dokument erscheint als Kachel. Klicke auf eine Kachel, um das Dokument zu öffnen.

**FC1404 · Deutsche Oberfläche · Desktop und Web**
[English guide](#english-guide) · [Quellcode](https://github.com/FC1404/remnote-gallery)

## Erste Galerie anlegen

1. Wähle in einer eigenen leeren Zeile **/Galerie → Galerie einfügen**. Der Text der Zeile ist zunächst ausgeblendet. Ein Klick auf die Überschrift ändert den Galerienamen.
2. Wähle **+** oder **Neues Dokument**. Trage einen Titel ein und füge bei Bedarf ein Bild über die Dateiauswahl, per Drag-and-drop oder mit **Strg+V** ein.
3. Um das Titelbild im Dokument zu ändern, ersetze das erste Bild in einer direkt untergeordneten Zeile. Alternativ kannst du **⋯ → Titelbild ändern** wählen.

## Ansicht einstellen

| Funktion | Bedienung |
| --- | --- |
| Zeile und Titel | Über das Reglersymbol lassen sich die ursprüngliche Zeile und die Kacheltitel einzeln einblenden. |
| Bilddarstellung | Wähle **Einpassen** für das ganze Bild, **Ausfüllen** für einen randlosen Ausschnitt oder **Dehnen** für eine Anpassung an die Kachel. Die Galerieauswahl ersetzt bisherige einzelne Darstellungsmodi. |
| Hover-Vorschau | Halte die Maus 500 ms über eine Kachel. Mit **Esc** oder durch Verlassen der Kachel schließt sich die Vorschau. Über das Reglersymbol lässt sie sich abschalten. |
| Vorschaugröße | Standardmäßig höchstens 600 × 400 Pixel. Über **⋯ → Vorschaugröße** kannst du für eine Kachel eigene Maße setzen. **Galeriegröße übernehmen** entfernt die Ausnahme. |
| Galerie sperren | Sperrt den Galerietitel und blendet die leere Kachel aus. Das **+** in der Kopfzeile bleibt verfügbar. Die Sperre ist kein Zugriffsschutz. |

**Achtung beim Löschen.** Nach der Bestätigung entfernt **Dokument löschen** das ausgewählte Dokument mit allen Untereinträgen. **Galerie löschen** entfernt die gesamte zugehörige RemNote-Zeile mit allen darunterliegenden Inhalten, auch Notizen ohne Kachel. Prüfe deshalb zuerst die ursprüngliche Zeile. **Abbrechen** schließt die Rückfrage.

## Datenschutz und Berechtigungen

- Das Plugin verwendet RemNote für Dokumente und Einstellungen. Es betreibt keinen eigenen Server und enthält keine Analyse- oder Trackingdienste. Es sendet keine Notiztexte oder Bilddateien an einen externen Verarbeitungsdienst.
- **Externe Bildquellen** können beim Anzeigen einer Kachel oder Vorschau direkt vom jeweiligen Anbieter geladen werden. Dieser kann unter anderem die IP-Adresse, den Zeitpunkt und die aufgerufene Bildadresse erhalten.
- Über das Plugin eingefügte Dateien bis 20 MiB werden im Browser als Standbild mit höchstens 1.200 Pixeln Kantenlänge verarbeitet und als eingebettete Bilddaten im Dokument gespeichert. Bewahre die Originale auf. Wer Zugriff auf das Dokument hat, kann das Bild sehen.
- Galerietitel, Sichtbarkeit, Sperre und Vorschaugrößen liegen im synchronisierten Plugin-Speicher. Bilddarstellungsmodi, ältere lokale Bilder und mögliche Sicherungskopien bei fehlgeschlagenen Schreibvorgängen liegen lokal. Prüfe beim Wechsel von der Entwicklungsversion, ob wichtige Bilder im Dokument vorhanden sind.
- **Lesen, Erstellen und Ändern in der gesamten Wissensdatenbank** ermöglichen den Befehl in beliebigen Zeilen sowie das Anlegen und Bearbeiten von Dokumenten und Bildzeilen. Löschrechte werden für die Powerups **bildergalerie** und **bildergalerie-dokument** angefordert. Das Plugin markiert das gewählte Dokument bei Bedarf nach Bestätigung zum Löschen.

## English guide

**Bildergalerie** displays direct child documents as image cards. The interface is in German. The plugin targets RemNote on desktop and web. Mobile support is disabled.

1. Choose **/Galerie → Galerie einfügen** on a dedicated empty line. Click the heading to rename the gallery.
2. Select **+** or **Neues Dokument**, enter a title, then choose, drop or paste an image. Click a card to open its document. The first image in a direct child line serves as the cover.
3. Use the sliders for the whole gallery or **⋯** for one card. **Bilddarstellung** offers fit, cover and stretch. Applying a gallery-wide display mode replaces individual display modes.
4. Hover for half a second to see the full image. **Vorschaugröße** sets maximum dimensions in pixels. The default is 600 × 400. Card overrides persist until you select **Galeriegröße übernehmen**. Press **Esc** to dismiss the preview.
5. The gallery lock protects the heading and hides the empty tile. The header **+** remains available. The lock does not restrict access.

**Deletion is recursive.** After confirmation, **Dokument löschen** removes the document and its descendants. **Galerie löschen** removes the entire gallery line and everything below it, including notes without cards. **Abbrechen** cancels.

### Privacy and permissions

The plugin uses RemNote storage, with no separate backend, analytics or third-party image processing. Externally linked images may be fetched from their hosts when displayed. Those hosts can receive the requested image URL, IP address and request time.

Images added through the plugin are processed in the browser as still images up to 1,200 pixels on the longest side and embedded in the document. Keep your originals. People with access to a shared document can see its images. Gallery titles, view preferences, locks and hover dimensions use synced plugin storage. Display modes, legacy covers and recovery copies after failed writes can remain local to the device.

The All scope allows reading, creating and editing Rems so the command can work on any line and manage documents and images. Delete access is requested for the two gallery Powerups. When needed, the plugin applies the document Powerup to the selected document after confirmation.

<!-- ignore-after -->

## Screenshots

![Example gallery with two documents](screenshots/gallery.png)

[Hover preview](screenshots/hover.png) · [Individual preview size](screenshots/tile.png)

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
