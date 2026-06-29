# Auto-fill View Property — Thymer Collection Plugin

A [Thymer](https://thymer.com) collection plugin that turns your views into **virtual sub-collections**:

- **Auto-fills** a `view` text property with the name of the active view whenever a new record is created.
- **Groups records by view** in the sidebar, in the same order as your views, with a click-to-navigate shortcut on each group.
- Records with no view value fall into an **Uncategorized** group at the bottom.

This lets you use a single collection across multiple views and instantly filter or browse records by where they were created.

---

## How it works

1. Render hooks (`afterRenderGalleryCard`, `afterRenderBoardCard`, `afterRenderTableCell`, `afterRenderCalendarEvent`) track which view is currently active.
2. When a `record.created` event fires, the plugin reads the tracked view name and sets the `view` property — but only if it is empty. **Existing values are never overwritten.**
3. `customizeSidebarItems` builds a grouped sidebar tree from the `view` property, respecting the view order defined in the collection config. Each group header navigates directly to its view when clicked.

---

## Requirements

- A **text property** on your collection (named `view` by default — configurable, see below).
- Thymer with plugin support enabled.

---

## Installation

### Step 1 — Add the `view` property to your collection

In your collection, add a new property:
- **Type:** Text
- **Name:** `view` (lowercase — or any name you prefer, see Configuration below)

### Step 2 — Enable the custom sidebar mode *(optional but recommended)*

This step activates the sidebar grouping feature. Skip it if you only want the auto-fill.

1. Open your collection settings → **General** tab → **Edit as Code**.
2. Find the `sidebar_display_mode` key and set it to:
   ```json
   "sidebar_display_mode": { "mode": "custom" }
   ```
3. Save.

### Step 3 — Install the plugin

1. Open the **Command Palette** (Cmd+P / Ctrl+P) and select **Plugins**.
2. Find your collection and click **Create Plugin** (or edit an existing one).
3. Paste the contents of [`plugin.js`](./plugin.js) into the **Custom Code** field.
4. Click **Save**.

> `plugin.json` is only used for local development with the Thymer Plugin SDK. You do not need it here.

### Step 4 — Hard-reload Thymer

Press **Cmd+Shift+R** (macOS) or **Ctrl+Shift+R** (Windows/Linux).

> This step is required. Event listeners are registered at startup — without a hard reload the plugin will not react to new records.

---

## Configuration

At the top of the plugin class, two properties let you customize behavior without digging into the code:

```js
DEBUG = false;
VIEW_PROPERTY = "view";
```

| Property | Default | Description |
|----------|---------|-------------|
| `DEBUG` | `false` | Set to `true` to enable console logs for troubleshooting |
| `VIEW_PROPERTY` | `"view"` | Name of the text property to auto-fill. Change this if your property has a different name (case-sensitive) |

Example — if your property is named `origine`:
```js
VIEW_PROPERTY = "origine";
```

---

## What you get

### Auto-fill
Any new record created while a view is open will have its `view` property set to that view's name automatically.

```
Open "Backlog" view → create a record → view = "Backlog"
Open "In Progress" view → create a record → view = "In Progress"
```

### Filter by view
Use Thymer's query syntax to filter records by origin view:
```
@"My Collection".view == "Backlog"
```

### Sidebar grouping
With `sidebar_display_mode` set to `custom`, the sidebar shows records grouped under collapsible view headings, in the same order as your views. Clicking a heading navigates directly to that view.

```
▶ Backlog        (icon from view)
▶ In Progress    (icon from view)
🧦 Uncategorized
```

---

## Debugging

If the property is not being filled, enable verbose logging:

1. In the Custom Code field, change `DEBUG = false` to `DEBUG = true` and save.
2. Hard-reload Thymer (**Cmd+Shift+R**).
3. Open the browser DevTools console (**F12**) and look for lines starting with `[auto-view]`.

| Log | Meaning |
|-----|---------|
| `[auto-view] onLoad collectionGuids=` | Plugin loaded correctly |
| `[auto-view] currentViewName updated:` | A view was detected |
| `[auto-view] record.created guid=` | A new record was caught |
| `[auto-view] set view = ...` | Property was set successfully |

---

## Known limitations

- **The view must render at least one existing record before you create a new one.** The plugin detects the active view by intercepting render calls. If the view is completely empty and you create the very first record, `currentViewName` may be `null` and the property will not be filled. You can set it manually in that case.

- **Works only with built-in view types** (gallery, board, table, calendar). Custom view types are not tracked.

- **This is a Collection Plugin** — it must be installed per collection and only affects records created in that collection.

- **Sidebar grouping requires `sidebar_display_mode: custom`** in the collection config. Without it, the auto-fill still works but the sidebar shows its default layout.

---

## Files

| File | Description |
|------|-------------|
| `plugin.js` | Plugin source — paste into the Custom Code field in Thymer |
| `plugin.json` | Metadata for local development with the Thymer Plugin SDK only |

---

## License

MIT
