# Changelog

## 1.0.6

- Embed the existing gallery stylesheet in the widget HTML and ship a no-op snippet.css for the host.

## 1.0.5

- Set the initial visibility of the RemNote row, card titles, hover previews, all gallery cards and the gallery lock in plugin settings. Also choose fit, cover or stretch as the initial image mode. These preferences are saved when a new gallery is inserted, and existing galleries keep their settings.
- Independently choose whether to insert native RemNote dividers above or below a newly created gallery. The plugin reuses existing adjacent dividers, and the dividers remain separate RemNote rows.
- The gallery deletion confirmation now fits its content and retains a small clearance only when the confirmation would overlap the original delete menu item.

The plugin ID and requested permissions are unchanged.

## 1.0.4

- Reorder cards by dragging them onto another card. The left and right halves insert the card before or after the target, with a thin insertion marker. Each gallery saves its order in synced plugin storage. Cards added later appear after the saved order. Locking a gallery prevents reordering.
- Set the default title for newly inserted galleries in plugin settings. Existing galleries keep their titles.
- Hover over the gallery heading to edit the title or toggle card visibility and locking directly. Active status icons remain visible beside the title, and all three controls use the same hover highlight.
- Card titles now display only the text. With titles visible, the lower image corners are square and the title completes the rounded card. Hiding titles rounds all four image corners. The gallery's image styling takes precedence over general RemNote image-rounding CSS.

The plugin ID, existing settings, and requested permissions are unchanged.

## 1.0.3

- Fixed the default medium card size at 208 × 154 px with titles visible. Toggling the sidebar now preserves the dimensions of all three presets and custom sizes.
- Cards wrap onto new rows as needed. Horizontal scrolling is available when a single card exceeds the gallery width.
- Added tests for sidebar changes, row wrapping and image sizes with titles shown and hidden.

Existing gallery settings, the plugin ID and requested permissions are unchanged.

## 1.0.2

- Hide all cards from the gallery settings. The heading, settings and **+** remain available.
- Restore the cards from the menu or click the crossed-out eye beside the heading.
- Click the lock beside the heading to unlock the gallery. Visibility and locking are saved independently for each gallery.

Existing galleries retain their settings. The plugin ID, storage keys and permissions are unchanged.

## 1.0.1

### Added

- Choose small, medium or large cards per gallery. Customize the width and height of each preset across all galleries.
- Set the initial card size and hover preview dimensions for new galleries. Existing galleries keep their selections and individual card overrides.

### Fixed

- Keep native document rows hidden from the first card onward when the gallery row is hidden. Leave separate notes visible.
- Align the nine gallery controls in plugin settings and keep card menus usable on small tiles.

The plugin ID, slash command, Powerup codes and requested permissions are unchanged.

## 1.0.0

First unlisted submission package, based on the local 0.10.0 prototype.

- Added the public repository URL, bilingual instructions, privacy notes and a build that produces PluginZip.zip.
- Preserved the original plugin ID, Powerup codes, settings keys and permissions.
- Included the gallery command, document covers, per-gallery and per-tile display modes, configurable hover previews and deletion confirmations.

This version number describes the submission package. RemNote approval is separate.
