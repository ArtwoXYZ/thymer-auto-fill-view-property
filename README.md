# Auto-fill View Property — Thymer Collection Plugin

A [Thymer](https://thymer.com) collection plugin that **automatically fills a `view` text property** with the name of the current view whenever a new record is created from that view.

This lets you use a **single collection across multiple views** and instantly know (or filter by) where each record was originally created.

---

## How it works

1. The plugin registers rendering hooks (`afterRenderGalleryCard`, `afterRenderBoardCard`, `afterRenderTableCell`, `afterRenderCalendarEvent`) to track which view is currently active.
2. When a `record.created` event fires for this collection, the plugin reads the tracked view name.
3. It then fetches the new record (with automatic retries, since the record may not be in the local cache immediately) and sets the `view` property, but only if it is empty.

> **Existing values are never overwritten.** If a record already has a value in the `view` field, the plugin leaves it alone.

---

## Requirements

- A **text property** named exactly `view` on your collection.
- Thymer with plugin support enabled.

---

## Installation

### Step 1 — Add the `view` property to your collection

In your collection, add a new property:
- **Type:** Text
- **Name:** `view` (lowercase, exact match)

### Step 2 — Create a Collection Plugin

1. Open the **Command Palette** (Cmd+P / Ctrl+P) and select **Plugins**.
2. Find your collection and click **Create Plugin** (or edit an existing one).
3. In the plugin code editor, paste the contents of [`plugin.js`](./plugin.js) into the **Custom Code** field.
4. Click **Save**.

> The `plugin.json` file in this repo is only used for local development with the Thymer Plugin SDK. You do not need it for a manual install, just set the plugin name and icon directly in the Thymer UI.

### Step 3 — Hard-reload Thymer

Press **Cmd+Shift+R** (macOS) or **Ctrl+Shift+R** (Windows/Linux).

> This step is required. Thymer registers event listeners at startup: without a hard reload, the plugin will not react to new records.

That's it. From now on, any new record created while a view is displayed will have its `view` property filled automatically.

---

## Usage example

Say your collection has three views: `Backlog`, `In Progress`, and `Done`.

- You open the `Backlog` view and add a new record → `view` is set to `Backlog`.
- You open the `In Progress` view and add a new record → `view` is set to `In Progress`.

You can then filter or group by the `view` property to separate records by where they were created.

---

## Debugging

If the property is not being filled, enable verbose logging:

1. In the Custom Code field, change `DEBUG = false` to `DEBUG = true` and save.
2. Hard-reload Thymer (**Cmd+Shift+R**).
3. Open the browser DevTools console (**F12**) and look for lines starting with `[auto-view]`.

Useful log lines:

| Log | Meaning |
|-----|---------|
| `[auto-view] onLoad collectionGuids=` | Plugin loaded correctly |
| `[auto-view] currentViewName updated via render hook:` | A view was detected |
| `[auto-view] record.created guid=` | A new record was caught |
| `[auto-view] set view = ...` | Property was set successfully |

---

## Known limitations

- **The view must render at least one existing record before you create a new one.** The plugin detects the active view by intercepting render calls. If the view is completely empty and you create the very first record, `currentViewName` may be `null` and the property will not be filled. You can set it manually in that case.

- **Works only with built-in view types** (gallery, board, table, calendar). Custom views registered by other plugins are not tracked.

- **This is a Collection Plugin**, it must be installed per collection. It will only fill the `view` property on records created in the collection it is installed on.

---

## Files

| File | Description |
|------|-------------|
| `plugin.js` | Plugin source: paste into the Custom Code field in Thymer |
| `plugin.json` | Metadata for local development with the Thymer Plugin SDK only |

---

## License

MIT
