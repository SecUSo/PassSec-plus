 async function main() {
    await PassSec.init();

    const nodeList = InputScanner.scanTargets();
    PassSec.debug(`Found ${nodeList.length} input/textarea elements.`);

    const storage = await browser.storage.local.get(
        ["passwordFieldType", "paymentFieldType", "personalFieldType", "devTrustedDomainsActivated",
            "devTrustedDomainsList", "userTrustedDomainsList"]
    );
    await FieldProcessor.processAndInject(nodeList, storage);
    Observer.start(storage);

     // what about tooltip if user has bad or no internet?
}


(async function init() {
     await main();
})();