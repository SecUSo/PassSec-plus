const Observer = {
    _DEBOUNCE_MS: 200,

    _mutationObserver: null,
    _pendingNodes: new Set(),
    _storage: null,

    /**
     * Start watching the document for dynamically added input/textarea elements.
     */
    start: function(storage) {
        this._storage = storage;

        /* Use method closure for a permanent reference to the same 'timeoutId' */
        this._scheduleProcessing = this._debounce(async () => await this._processPendingNodes(), this._DEBOUNCE_MS);

        this._mutationObserver = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        this._pendingNodes.add(node);
                    }
                }
            }

            if (this._pendingNodes.size > 0) this._scheduleProcessing();
        });

        this._mutationObserver.observe(document.body, { childList: true, subtree: true });
    },

    /**
     * Creates a debounced function that delays execution until after a specific wait time has elapsed
     * since the last method call.
     * @returns {(function(...[*]): void)|*} - A new function that resets the timer on every call.
     */
    _debounce: function(fn, waitMs) {
        let timeoutId = null;

        return (...args) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => fn(...args), waitMs);
        }
    },

    /**
     * Filters newly mutated DOM elements and passes valid targets to the processing pipeline.
     *
     * Resolves pending nodes accumulated during the debounce window, ensuring only document-connected
     * elements are parsed. It checks both the newly added nodes and their descendants for
     * valid input/textarea selectors before triggering security state calculations and CSS injection.
     */
    _processPendingNodes: async function() {
        const nodes = Array.from(this._pendingNodes).filter((node) => node.isConnected);
        this._pendingNodes.clear();

        try {
            const matches = new Set();

            for (const node of nodes) {
                if (node.matches(InputScanner.SELECTOR)) {
                    matches.add(node);
                    continue;
                }

                const matchedDescendants = node.querySelectorAll(InputScanner.SELECTOR);
                for (const desc of matchedDescendants) matches.add(desc);
            }

            if (matches.size > 0) {
                const matchesArray = Array.from(matches);
                PassSec.debug(`MutationObserver detected ${matchesArray.length} connected input or textarea elements added to the page.`);
                await FieldProcessor.processAndInject(matchesArray, this._storage);
            }
        } catch (e) { }
    }
}