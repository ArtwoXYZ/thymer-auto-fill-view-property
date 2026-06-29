/**
 * Auto-fill View Property Plugin
 *
 * When a new record is created from a collection view, this plugin:
 *   1. Automatically fills the "view" text property with the name of the current view.
 *   2. Groups records by view in the sidebar (requires sidebar_display_mode = "custom").
 *
 * This lets you filter records by their origin view:
 *   @"Collection".view == "My View Name"
 *
 * Setup:
 *   1. Add a text property named "view" to your collection.
 *   2. In collection settings → Edit as Code, set:
 *        "sidebar_display_mode": { "mode": "custom" }
 *   3. Paste this code in the collection's Plugin → Custom Code field.
 *   4. Save and hard-reload Thymer (Cmd+Shift+R / Ctrl+Shift+R).
 */

class Plugin extends CollectionPlugin {

	DEBUG = false;

	// Name of the text property to auto-fill with the view name.
	// Change this if your property is named differently (case-sensitive).
	VIEW_PROPERTY = "view";

	onLoad() {
		const knownGuids = new Set();
		try { if (this.collectionRoot?.guid)    knownGuids.add(this.collectionRoot.guid); } catch(e) {}
		try { if (this.collection?.getGuid?.()) knownGuids.add(this.collection.getGuid()); } catch(e) {}
		try { if (this.collection?.guid)        knownGuids.add(this.collection.guid); } catch(e) {}

		if (this.DEBUG) console.log('[auto-view] onLoad collectionGuids=', [...knownGuids]);

		// ── Sidebar: group records by their "view" property ──────────────────────
		// Requires: sidebar_display_mode = { "mode": "custom" } in collection config
		this.customizeSidebarItems(async ({records}) => {
			// Build ordered maps from the collection config (view label → icon, view label → id)
			const viewOrder = [];
			const viewIcons = new Map();
			const viewIds = new Map();
			try {
				const config = this.collection.getConfiguration();
				for (const v of (config.views || [])) {
					if (v.label) {
						viewOrder.push(v.label);
						viewIcons.set(v.label, v.icon || null);
						viewIds.set(v.label, v.id);
					}
				}
			} catch(e) {}

			const groups = new Map();
			const ungrouped = [];

			for (const record of records) {
				const viewName = record.text(this.VIEW_PROPERTY);
				if (viewName) {
					if (!groups.has(viewName)) groups.set(viewName, []);
					groups.get(viewName).push(record);
				} else {
					ungrouped.push(record);
				}
			}

			// Sort groups by the order views appear in the collection config
			const sortedGroupNames = [
				...viewOrder.filter(name => groups.has(name)),
				...[...groups.keys()].filter(name => !viewOrder.includes(name)),
			];

			const collGuid = this.collectionRoot?.guid || null;
			const nodes = [];

			for (const viewName of sortedGroupNames) {
				const groupRecords = groups.get(viewName);
				const icon = viewIcons.get(viewName);
				const viewId = viewIds.get(viewName);
				const node = {
					label: viewName,
					children: groupRecords.map(r => ({
						label: r.getName(),
						recordGuid: r.guid,
					})),
				};
				if (icon) node.icon = icon;
				if (viewId && collGuid) {
					node.onOpen = () => {
						const panel = this.ui.getActivePanel();
						if (!panel) return;
						const wsguid = panel.getNavigation()?.workspaceGuid || null;
						panel.navigateTo({ type: 'overview', rootId: collGuid, subId: viewId, workspaceGuid: wsguid });
					};
				}
				nodes.push(node);
			}

			if (ungrouped.length > 0) {
				nodes.push({
					label: "Uncategorized",
					icon: "ti-sock",
					children: ungrouped.map(r => ({
						label: r.getName(),
						recordGuid: r.guid,
					})),
				});
			}

			if (this.DEBUG) console.log('[auto-view] sidebar nodes:', nodes);
			return nodes;
		});

		// ── Auto-fill: track active view name via render hooks ───────────────────
		let currentViewName = null;

		const trackView = ({view}) => {
			if (view?.name && view.name !== currentViewName) {
				currentViewName = view.name;
				if (this.DEBUG) console.log('[auto-view] currentViewName updated:', currentViewName);
			}
		};

		this.views.afterRenderGalleryCard(null, trackView);
		this.views.afterRenderBoardCard(null, trackView);
		this.views.afterRenderTableCell(null, trackView);
		this.views.afterRenderCalendarEvent(null, trackView);

		const applyToRecord = (guid, viewName, attempt = 0) => {
			const record = this.data.getRecord(guid);
			if (!record) {
				if (attempt < 20) setTimeout(() => applyToRecord(guid, viewName, attempt + 1), 50);
				return;
			}
			const viewProp = record.prop(this.VIEW_PROPERTY);
			if (!viewProp) return;
			if (viewProp.text() != null) return;
			viewProp.set(viewName);
			if (this.DEBUG) console.log('[auto-view] set view =', viewName, 'on record', guid);
		};

		this.events.on('record.created', (ev) => {
			if (knownGuids.size > 0 && !knownGuids.has(ev.collectionGuid)) return;
			if (this.DEBUG) console.log('[auto-view] record.created guid=', ev.recordGuid, 'currentViewName=', currentViewName);
			if (!currentViewName) return;
			applyToRecord(ev.recordGuid, currentViewName);
		});
	}
}
