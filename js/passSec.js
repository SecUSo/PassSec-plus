const PassSec = {
    isDebug: true,
    extVersion: null,
    publicSuffixList: null,
    locationObj: null,
    locationDomain: null,
    locationDomainTrustLevel: null,
    nodeSecurityState: new Map(),

    // randomized variables to minimize attackers information
    imageIndex: Math.floor(Math.random() * 10) + 1,
    greenCSSAttribute: "PassSec-" + crypto.randomUUID(),
    orangeCSSAttribute: "PassSec-" + crypto.randomUUID(),
    greyCSSAttribute: "PassSec-" + crypto.randomUUID(),
    redCSSAttribute: "PassSec-" + crypto.randomUUID(),

    /**
     * Initialize the global PassSec object.
     */
    init: async function() {
        this.extVersion = browser.runtime.getManifest().version;
        this.locationObj = new URL(window.location.href);

        const tldData = await browser.runtime.sendMessage({ action: "TLD" });
        this.publicSuffixList.parse(tldData, punycode.toASCII);

        this.locationDomain = this.extractDomain(this.locationObj.hostname);
    },

    /**
     * Extract the domain from a given hostname using the public suffix list.
     * @returns {string|*} - The extracted domain or the original hostname if no domain is found.
     */
    extractDomain: function(hostname) {
        const domain = this.publicSuffixList.getDomain(hostname);
        return domain ? domain : hostname;
    },

    /**
     * Log debug messages to the console if debugging is enabled.
     */
    debug: function(...args) {
        if (this.isDebug) console.log("%c[PassSec Debug]", "color: #00ff00; font-weight: bold;", ...args);
    },

    /**
     * Inject the extension's custom CSS code through the background script into the page.
     *
     * It uses the 'scripting.insertCSS' api of the browser, since simple <style> tags are easily manipulatable.
     */
    injectCustomCSS: async function() {
        await browser.runtime.sendMessage({
            action: "injectCustomCSS",
            imageIndex: this.imageIndex,
            cssAttributes: [this.greenCSSAttribute, this.orangeCSSAttribute, this.greyCSSAttribute, this.redCSSAttribute]
        });
    },

    /**
     * Determine and cache this page's domain trust level.
     */
    determineLocationDomainTrustLevel: function(storage) {
        if (this.locationDomainTrustLevel === null) {
            this.locationDomainTrustLevel = SecurityStatus.determineDomainTrustLevel(
                this.locationDomain,
                storage.devTrustedDomainsActivated,
                storage.devTrustedDomainsList,
                storage.userTrustedDomainsList
            );
        }

        return this.locationDomainTrustLevel;
    }
}