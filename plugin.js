/**
 * Auto-fill View Property Plugin
 *
 * When a new record is created from a collection view, this plugin automatically fills
 * the "view" property (if it exists on the record) with the name of the current view.
 *
 * Setup:
 *   1. Add a text property named "view" to your collection.
 *   2. Paste this code in the collection's Plugin → Custom Code field.
 *   3. Save and hard-reload Thymer (Cmd+Shift+R / Ctrl+Shift+R).
 */

class Plugin extends CollectionPlugin {

	DEBUG = false;

	onLoad() {
		const knownGuids = new Set();
		try { if (this.collectionRoot?.guid)    knownGuids.add(this.collectionRoot.guid); } catch(e) {}
		try { if (this.collection?.getGuid?.()) knownGuids.add(this.collection.getGuid()); } catch(e) {}
		try { if (this.collection?.guid)        knownGuids.add(this.collection.guid); } catch(e) {}

		if (this.DEBUG) console.log('[auto-view] onLoad collectionGuids=', [...knownGuids]);

		// Track the active view name via render hooks — these receive view.name directly,
		// which is more reliable than trying to parse panel navigation state.
		let currentViewName = null;

		const trackView = ({view}) => {
			if (view?.name && view.name !== currentViewName) {
				currentViewName = view.name;
				if (this.DEBUG) console.log('[auto-view] currentViewName updated via render hook:', currentViewName);
			}
		};

		this.views.afterRenderGalleryCard(null, trackView);
		this.views.afterRenderBoardCard(null, trackView);
		this.views.afterRenderTableCell(null, trackView);
		this.views.afterRenderCalendarEvent(null, trackView);

		// Apply the view property with retries because ev.getRecord() may return null
		// if the record isn't available yet at event time.
		const applyToRecord = (guid, viewName, attempt = 0) => {
			const record = this.data.getRecord(guid);
			if (this.DEBUG && attempt === 0) console.log('[auto-view] applyToRecord attempt=0 guid=', guid, 'record=', !!record, 'viewName=', viewName);
			if (!record) {
				if (attempt < 20) setTimeout(() => applyToRecord(guid, viewName, attempt + 1), 50);
				return;
			}
			const viewProp = record.prop("view");
			if (this.DEBUG) console.log('[auto-view] viewProp=', viewProp, 'text=', viewProp?.text());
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
