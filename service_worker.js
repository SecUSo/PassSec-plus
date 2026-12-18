const initialStorage = new Map([
    ["passwordFieldType", true],
    ["personalFieldType", true],
    ["paymentFieldType", true],

    ["devTrustedDomainsActivated", true],
    ["devTrustedDomainsList", []],

    ["userTrustedDomainsList", ["kit.edu"]]
]);


const TLD_CACHE_TTL_MS = 24 * 60 * 60 * 1000;


/**
 * Initialize the storage with default values if they are not already set.
 */
const initializeStorage = async () => {
    const currentStorage = await browser.storage.local.get(null);
    const newStorage = {};

    for (const [key, value] of initialStorage.entries()) {
        if (currentStorage[key] === undefined) {
            newStorage[key] = value;
        }
    }

    if (Object.keys(newStorage).length > 0) {
        await browser.storage.local.set(newStorage);
    }
}


const onInstalledHandler = async (details) => {
    await initializeStorage();
}


/**
 * Fetch the TLD data from the public suffix list, using a cache to avoid frequent network requests.
 * @returns {Promise<*|string>} - The TLD data as a string, either from cache or fetched from the network.
 */
const fetchTLDWithCache = async () => {
    const cache = await browser.storage.local.get(["tldData", "tldCacheTime"]);

    if (cache.tldData && cache.tldCacheTime && (Date.now() - cache.tldCacheTime) < TLD_CACHE_TTL_MS) {
        return cache.tldData;
    }

    const res = await fetch("https://publicsuffix.org/list/public_suffix_list.dat");
    if (!res.ok) throw new Error(`TLD fetch failed: ${res.status}`);

    const text = await res.text();
    await browser.storage.local.set({ tldData: text, tldCacheTime: Date.now() });

    return text;
}


/**
 * Generates a dynamic CSS string applying visual security indicators to input fields.
 *
 * Uses randomized attribute selectors for each case (green, orange, grey, red) to prevent page scripts from
 * easily spoofing or detecting the extension's visual state.
 */
const getCustomCSS = (imageIndex, greenAttr, orangeAttr, greyAttr, redAttr) => {
    const greenImageURL = browser.runtime.getURL(`skin/check/gruen/gr_icon${imageIndex}.png`);
    const orangeImageURL = browser.runtime.getURL(`skin/check/orange/o_icon${imageIndex}.png`);
    const greyImageURL = browser.runtime.getURL(`skin/check/grey/gr_icon${imageIndex}.png`);
    const redImageURL = browser.runtime.getURL("skin/yellow_triangle.png");

    return `
        input[${greenAttr}], textarea[${greenAttr}] {
            outline: 3px solid #4dbc4f !important;
            outline-offset: -1px !important;
            background-image: url("${greenImageURL}") !important;
            background-repeat: no-repeat !important;
            background-size: auto calc(100% - 4px) !important;
            background-position: right 2px center !important;
        }
        input[${orangeAttr}], textarea[${orangeAttr}] {
            outline: 3px solid orange !important;
            outline-offset: -1px !important;
            background-image: url("${orangeImageURL}") !important;
            background-repeat: no-repeat !important;
            background-size: auto calc(100% - 4px) !important;
            background-position: right 2px center !important;
        }
        input[${greyAttr}], textarea[${greyAttr}] {
            outline: 3px solid #bfb9b9 !important;
            outline-offset: -1px !important;
            background-image: url("${greyImageURL}") !important;
            background-repeat: no-repeat !important;
            background-size: auto calc(100% - 4px) !important;
            background-position: right 2px center !important;
        }
        input[${redAttr}], textarea[${redAttr}] {
            outline: 3px solid red !important;
            outline-offset: -1px !important;
            background-image: url("${redImageURL}") !important;
            background-repeat: no-repeat !important;
            background-size: auto calc(100% - 4px) !important;
            background-color: rgba(255, 0, 0, 0.1) !important;
            background-position: right 2px center !important;
        }
    `;
}


/**
 *
 * @param request
 * @param sender
 * @param sendResponse
 * @returns {boolean}
 */
const onMessageHandler = (request, sender, sendResponse) => {
    (async () => {
        try {
            switch (request.action) {
                case "TLD": {
                    const text = await fetchTLDWithCache();
                    sendResponse(text);
                    break;
                }

                case "injectCustomCSS": {
                    const [green, orange, grey, red] = request.cssAttributes;
                    const cssCode = getCustomCSS(request.imageIndex, green, orange, grey, red);

                    await browser.scripting.insertCSS({
                        target: { tabId: sender.tab.id, frameIds: [sender.frameId] },
                        css: cssCode
                    });

                    sendResponse("success");
                    break;
                }

                default:
                    console.warn(`Received message with unknown name: "${request.action}"`);
                    sendResponse(null);
            }

        } catch (e) {
            console.error("Error in onMessageHandler:", e);
            sendResponse(null);
        }
    })();

    return true;  // Indicates that the response will be sent asynchronously
}


browser.runtime.onInstalled.addListener(onInstalledHandler);
browser.runtime.onMessage.addListener(onMessageHandler);