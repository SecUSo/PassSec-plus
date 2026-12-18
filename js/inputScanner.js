const InputScanner = {
    // next: only input or textarea elements that have the ".form" attribute
    SELECTOR: 'input:not([type=submit],[type=reset],[type=button],[type=image],[type=radio],[type=checkbox]):read-write,textarea:read-write',

    /**
     * Scans the document for input and textarea elements that are writable.
     * @returns {NodeListOf<Element>} - A NodeList of matching input and textarea elements.
     */
    scanTargets: function() {
        return document.querySelectorAll(this.SELECTOR);
    },

    /**
     * Determines the type of the given node based on its attributes.
     *
     * It checks for:
     * 1) password fields,
     * 2) personal information fields like username, email, etc. and
     * 3) payment fields like credit card number, Iban, etc.
     * @returns {{}} - An dictionary with boolean values for each type.
     */
    determineFieldTypes: function(node) {
        const determineMap = {};

        determineMap.password = (attrName) => {
            const attr = node.getAttribute(attrName);
            if (!attr) return false;

            return attr.toLowerCase().match(/pass(word|text|phrase|field)?|pw\w*/);
        };

        determineMap.payment = (attrName) => {
            const attr = node.getAttribute(attrName);
            if (!attr) return false;

            const code = /(gift|promo)(card|code)|voucher|coupon/;
            const bank = /iban|(konto|account)(nr|nummer|number|bank)|blz|bankleitzahl|sortcode/;
            // Following regular expressions are mainly from https://code.google.com/p/chromium/codesearch#chromium/src/out/Debug/gen/autofill_regex_constants.cc
            // License: https://cs.chromium.org/chromium/src/LICENSE
            let cc = /pay|ccard|(card|cc).?holder|name.*\\bon\\b.*card|(card|cc).?name|cc.?full.?name|owner|karteninhaber|(card|cc|acct|kk).?(number|#|n[or]|num|nummer)|verification|card identification|security code|card code|cvn|cvv|cvc|csc|(card|cc|payment).?type|payment.?method|expir|exp.*mo|exp.*date|ccmonth|cardmonth|gueltig|g\xc3\xbcltig|monat|exp|^\/|year|ablaufdatum|gueltig|g\xc3\xbcltig|jahr|exp.*date.*[^y]yy([^y]|$)|expir|exp.*date/;

            const attrLow = attr.toLowerCase();
            return attrLow.match(cc) || attrLow.match(code) || attrLow.match(bank);
        };

        determineMap.personal = (attrName) => {
            const attr = node.getAttribute(attrName);
            if (!attr) return false;

            let book = /(buchungs|booking)(code|nummer|number)/;
            // Following Regular Expressions are mainly from https://code.google.com/p/chromium/codesearch#chromium/src/out/Debug/gen/autofill_regex_constants.cc
            // License: https://cs.chromium.org/chromium/src/LICENSE
            let addr = /province|region|company|business|organization|organisation|firma|firmenname|address.*line|address1|addr1|street|strasse|stra\xc3\x9f|hausnummer|housenumber|house.?name|address|address.*line2|address2|addr2|street|suite|unit|adresszusatz|erg\xc3\xa4nzende.?angaben|address|line|address.*line[3-9]|address[3-9]|addr[3-9]|street|line[3-9]|lookup|country|countries|location|zip|postal|post.*code|pcode|postleitzahl|plz|zip|^-$|post2|city|town|ort|stadt|state|county|region|province|land/;
            let email = /e.?mail/;
            let name = /user.?name|user.?id|nickname|maiden name|title|titel|anrede|prefix|suffix|vollst\xc3\xa4ndiger.?name|^name|full.?name|your.?name|customer.?name|firstandlastname|bill.?name|ship.?name|first.*name|initials|fname|first$|vorname|middle.*initial|m\\.i\\.|mi$|\\bmi\\b|middle.*name|mname|middle$|last.*name|lname|surname|last$|secondname|nachname/;
            let tel = /phone|mobile|telefonnummer|telefon|telefax|handy|fax|country.*code|ccode|_cc|area.*code|acode|area|vorwahl|prefix|exchange|suffix/;

            const attrLow = attr.toLowerCase();
            return attrLow.match(book) || attrLow.match(addr) || attrLow.match(email) || attrLow.match(name) || attrLow.match(tel);
        };

        const typeDict = {};
        for (const type in determineMap) {
            typeDict[type] = ["id", "name", "placeholder", "title", "autocomplete"].some((attrName) => determineMap[type](attrName));
        }

        return typeDict;
    },

    /**
     * Decides the final type of the field based on the determined field types and the storage settings.
     *
     * If multiple types are detected, the priority is:
     * 1) password,
     * 2) payment,
     * 3) personal.
     *
     * If a type is detected but deactivated in storage, it will return the deactivated version of that type.
     * Otherwise, it will return "unknown" if no types are detected.
     * @returns {string} - The final type of the field.
     */
    decideFinalType: function(fieldTypesDict, storage) {
        if (fieldTypesDict.password) {
            if (storage.passwordFieldType) {
                return "password";
            } else {
                return "password_deactivated";
            }
        }

        if (fieldTypesDict.payment) {
            if (storage.paymentFieldType) {
                return "payment";
            } else {
                return "payment_deactivated";
            }
        }

        if (fieldTypesDict.personal) {
            if (storage.personalFieldType) {
                return "personal";
            } else {
                return "personal_deactivated";
            }
        }

        return "unknown";
    }
}