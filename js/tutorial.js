let pages = null;
let tutorialCompleted = false;  // todo: later load flag from storage
let lang = chrome.i18n.getUILanguage().substring(0, 2);
if (lang !== "de") lang = "en";

const CASES = {
    grey: { text: "Password", img: `skin/tutorial/${lang}/grey_case_kit-shop.de_${lang}.png` },
    green: { text: "Password", img: "" },
    red: { text: "Password", img: `skin/tutorial/${lang}/red_case_${lang}.png` }
};


function init() {
    pages = [...document.querySelectorAll(".page")];
    renderDemos();
    fillSettingsImages();
    setTexts();
    initNavigation();
    showPage();
}


function renderDemos() {
    const template = document.getElementById("demoTemplate");

    document.querySelectorAll(".demo").forEach(slot => {
        const caseDef = CASES[slot.dataset.case];
        if (!caseDef) return;

        const demo = template.content.cloneNode(true);
        demo.querySelector(".addressBarText").textContent = caseDef.text;
        demo.querySelector("img").src = caseDef.img;
        slot.append(demo);
    });
}


function fillSettingsImages() {
    document.getElementById("settingsImgOne").src = `skin/tutorial/${lang}/settingsOne_${lang}.png`;
    document.getElementById("settingsImgTwo").src = `skin/tutorial/${lang}/settingsTwo_${lang}.png`;
    document.getElementById("redCaseImgWithException").src = `skin/tutorial/${lang}/red_case_exception_${lang}.png`;
}


/**
 * Set the text content of all elements with a data-i18n attribute to the corresponding message.
 * If the message is not found, the key itself will be used as the text content.
 *
 * The tag name (fat) in the example message "This is the <fat>domain</fat> of the ..." is used as the CSS class name.
 */
function setTexts() {
    document.querySelectorAll("[data-i18n]").forEach(el => {
        const key = el.dataset.i18n;
        const msg = chrome.i18n.getMessage(key) || key;  // todo: change later to browser.

        const parts = msg.split(/<(\w+)>(.*?)<\/\1>/);
        el.replaceChildren();
        for (let i = 0; i < parts.length; i += 3) {
            el.append(parts[i]);
            if (i + 1 < parts.length) {
                const span = document.createElement("span");
                span.className = parts[i + 1];
                span.textContent = parts[i + 2];
                el.append(span);
            }
        }
    });
}


/**
 * Initialize the navigation buttons by adding click event listeners to them.
 */
function initNavigation() {
    document.getElementById("navPrevBtn").addEventListener("click", () => {
        const idx = currentIndex();
        if (idx > 0) location.hash = pages[idx - 1].id;
    });

    document.getElementById("navNextBtn").addEventListener("click", () => {
        const idx = currentIndex();
        if (idx < pages.length - 1) location.hash = pages[idx + 1].id;
    });

    document.getElementById("navFinishBtn").addEventListener("click", () => {
        chrome.tabs.getCurrent(tab => chrome.tabs.remove(tab.id));
    });

    window.addEventListener("hashchange", showPage);
}


/**
 * Get the index of the current page based on the location hash.
 * If the hash does not match any page, return 0 (the first page).
 */
function currentIndex() {
    const index = pages.findIndex(page => "#" + page.id === location.hash);
    return index === -1 ? 0 : index;
}


/**
 * Show the current page based on the location hash and update the navigation buttons accordingly.
 * If the current page is the last page, set tutorialCompleted to true.
 */
function showPage() {
    const idx = currentIndex();
    pages.forEach((page, i) => page.hidden = i !== idx);

    document.querySelectorAll(".pageNav a").forEach(link => {
        if (link.hash === "#" + pages[idx].id) link.classList.add("selected");
        else link.classList.remove("selected");
    });

    document.getElementById("navPrevBtn").disabled = idx === 0;
    document.getElementById("navNextBtn").disabled = idx === pages.length - 1;

    if (idx === pages.length - 1) tutorialCompleted = true;  // todo: later store flag in storage
    document.getElementById("navFinishBtn").disabled = !tutorialCompleted;

    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
}


document.addEventListener("DOMContentLoaded", init);