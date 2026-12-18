const FieldProcessor = {

    /**
     * Unified pipeline to evaluate elements and apply visual security rules.
     */
    processAndInject: async function(nodeList, storage) {
        await this.processTargets(nodeList, storage);
        await PassSec.injectCustomCSS();
    },

    /**
     * Iterates through target nodes to evaluate their security context and apply randomized CSS markers.
     *
     * For each valid input or textarea, this method attempts to categorize its purpose (password, payment, personal).
     * If a valid category is found and active in storage, it calculates the form's security state and applies the
     * corresponding CSS tracking attribute.
     */
    processTargets: async function(nodeList, storage) {
        const domainTrustLevel = PassSec.determineLocationDomainTrustLevel(storage);

        for (const node of nodeList) {
            if (!node.matches(InputScanner.SELECTOR)) continue;

            const fieldTypes = InputScanner.determineFieldTypes(node);
            const finalType = InputScanner.decideFinalType(fieldTypes, storage);

            let secState = null;
            let cssAttr = null;
            if (!(finalType === "unknown" || finalType.endsWith("_deactivated"))) {
                secState = await SecurityStatus.calculateSecurityStatus(node, PassSec.locationObj, PassSec.locationDomain, domainTrustLevel);
                cssAttr = SecurityStatus.computeCSSAttribute(secState);
                node.setAttribute(cssAttr, "");
            }

            PassSec.nodeSecurityState.set(node, {"finalType": finalType, "secState": secState, "cssAttribute": cssAttr });
            node.classList.add("PassSec-processed");

            PassSec.debug(`Final Type: '${finalType}' selected out of [${Object.keys(fieldTypes).filter((k) => fieldTypes[k]).join(", ")}], got secState: ${JSON.stringify(secState)} and cssAttribute: ${cssAttr}, Node:`, node);
        }
    }
}