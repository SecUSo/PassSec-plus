class SecurityState {
    constructor({ domainTrustLevel = null, isLocationHttps = null, isFormHttps = null, isSameDomain = null } = {}) {
        this.domainTrustLevel = domainTrustLevel;
        this.isLocationHttps = isLocationHttps;
        this.isFormHttps = isFormHttps;
        this.isSameDomain = isSameDomain;
    }

    get isFullySecure() {
        return this.isLocationHttps === true && this.isFormHttps === true && this.isSameDomain === true;
    }
}


const SecurityStatus = {
    DOMAIN_TRUST_LEVEL: Object.freeze({
        DEVELOPER_TRUSTED: 'DEVELOPER_TRUSTED',
        USER_TRUSTED: 'USER_TRUSTED',
        UNTRUSTED: 'UNTRUSTED'
    }),

    /**
     * Calculate the security status of a given node based on its form action, the current location and the user storage.
     * @returns {Promise<SecurityState>} - A SecurityState object containing the security information.
     */
    calculateSecurityStatus: async function(node, locationObj, locationDomain, domainTrustLevel) {
        const isLocationHttps = locationObj.protocol === "https:";
        if (!isLocationHttps) {
            // next: check if https is available and set PassSec variable; do only once, else use PassSec variable
        }

        let isFormHttps = null;
        let isSameDomain = null;
        try {
            const formURL = new URL(node.form.action);
            const formDomain = PassSec.extractDomain(formURL.hostname);

            isFormHttps = formURL.protocol === "https:";
            isSameDomain = formDomain === locationDomain;
        } catch (e) { }

        return new SecurityState({ domainTrustLevel, isLocationHttps, isFormHttps, isSameDomain });
    },

    /**
     * Compute the node attribute for a given security state based on its trust level and security status.
     * @returns {string} - The CSS attribute name corresponding to the security state.
     */
    computeCSSAttribute: function(secState) {
        if (secState.domainTrustLevel === this.DOMAIN_TRUST_LEVEL.DEVELOPER_TRUSTED || secState.domainTrustLevel === this.DOMAIN_TRUST_LEVEL.USER_TRUSTED) {
            if (secState.isFullySecure) {
                return PassSec.greenCSSAttribute;
            } else {
                return PassSec.orangeCSSAttribute;
            }

        } else if (secState.domainTrustLevel === this.DOMAIN_TRUST_LEVEL.UNTRUSTED) {
            if (secState.isFullySecure) {
                return PassSec.greyCSSAttribute;
            } else {
                return PassSec.redCSSAttribute;
            }
        }
    },

    /**
     * Determine the trust level of a domain based on developer and user trusted domains.
     * @returns {string} - The trust level of the domain: 'DEVELOPER_TRUSTED', 'USER_TRUSTED' or 'UNTRUSTED'.
     */
    determineDomainTrustLevel: function(locationDomain, devTrustedDomainsActivated, devTrustedDomainsList, userTrustedDomainsList) {
        if (devTrustedDomainsActivated && devTrustedDomainsList.some(domain => (locationDomain === domain))) {
            return this.DOMAIN_TRUST_LEVEL.DEVELOPER_TRUSTED;
        }

        if (userTrustedDomainsList.some(domain => (locationDomain === domain))) {
            return this.DOMAIN_TRUST_LEVEL.USER_TRUSTED;
        }

        return this.DOMAIN_TRUST_LEVEL.UNTRUSTED;
    }
}