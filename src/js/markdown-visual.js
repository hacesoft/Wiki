/** Převod mezi Markdownem Wiki a vizuálním editorem. a = pole, fn = funkce, o = objekt, s = řetězec. */
(() => {
    const fnUnsupported = () => { throw new Error('Markdown source is required for this content.'); };

    /** Vytvoří převodník pro jednu stránku a její adresy příloh. */
    window.HcHomeWikiMarkdownVisual = (fnRender, fnResolveImage) => {
        const oOriginalLinks = new Map();

        /** Vykreslí Markdown a zachová původní relativní cesty médií. */
        const fnToDom = (sMarkdown) => {
            const oReferences = new Map();
            const oTemplate = document.createElement('template');
            const oFragment = fnRender(sMarkdown, sSource => {
                if (!fnResolveImage(sSource)) fnUnsupported();
                const sKey = 'data:image/png;base64,' + btoa('wiki-image:' + oReferences.size);
                oReferences.set(sKey, sSource);
                return sKey;
            });
            oTemplate.content.append(oFragment);
            for (const oImage of oTemplate.content.querySelectorAll('img[src]')) {
                const sSource = oReferences.get(oImage.getAttribute('src'));
                if (!sSource) fnUnsupported();
                oImage.removeAttribute('src');
                oImage.setAttribute('data-hc-image-source', sSource);
            }
            return oTemplate.content;
        };

        /** Zapíše bezpečnou část DOM do Markdownu a zaznamená jeho významovou strukturu. */
        const fnConvert = (oRoot) => {
            const aShape = [];
            const fnInline = (oElement, bInMark = false) => Array.from(oElement.childNodes, oNode => {
                if (oNode.nodeType === Node.TEXT_NODE) return oNode.textContent;
                if (!(oNode instanceof HTMLElement)) return '';
                const sTag = oNode.tagName.toLowerCase();
                const oMarks = { b: ['**','**'], strong: ['**','**'], em: ['*','*'], i: ['*','*'],
                    u: ['<u>','</u>'], s: ['~~','~~'], del: ['~~','~~'], strike: ['~~','~~'],
                    mark: ['<mark>','</mark>'], code: ['`','`'] };
                if (sTag === 'input') return '';
                if (sTag === 'br' && oElement.childNodes.length === 1) return '';
                if (sTag === 'a') {
                    if (bInMark) fnUnsupported();
                    const sAddress = oNode.getAttribute('href') ?? '';
                    const sSource = oOriginalLinks.get(sAddress) ?? sAddress;
                    const sText = fnInline(oNode, true);
                    if (!sText || /[\]\n]/.test(sText) || !sSource || /[()\s]/.test(sSource)) fnUnsupported();
                    aShape.push('link');
                    return '[' + sText + '](' + sSource + ')';
                }
                if (sTag === 'img') {
                    const sSource = oNode.getAttribute('data-hc-image-source') ?? '';
                    const sAlt = oNode.getAttribute('alt') ?? '';
                    if (bInMark || !sSource || !sAlt || /[()\s]/.test(sSource) || /[\]\n]/.test(sAlt) || !fnResolveImage(sSource)) fnUnsupported();
                    aShape.push('image');
                    return '![' + sAlt + '](' + sSource + ')';
                }
                const aMark = oMarks[sTag];
                if (!aMark || bInMark || oNode.getAttribute('style')) fnUnsupported();
                const sText = fnInline(oNode, true);
                if (!sText || sText.includes('\n')) fnUnsupported();
                aShape.push(aMark[0]);
                return aMark[0] + sText + aMark[1];
            }).join('');

            const fnBlocks = (oParent) => Array.from(oParent.children, (oBlock) => {
                const sTag = oBlock.tagName.toLowerCase();
                if (sTag === 'p' || /^h[1-3]$/.test(sTag)) {
                    if (oBlock.getAttribute('style')) fnUnsupported();
                    const sText = fnInline(oBlock);
                    if (sText.includes('\n')) fnUnsupported();
                    if (!sText) return '';
                    aShape.push(sTag);
                    return sTag === 'p' ? sText : '#'.repeat(Number(sTag[1])) + ' ' + sText;
                }
                if (sTag === 'hr') { aShape.push('hr'); return '---'; }
                if (sTag === 'pre') {
                    if (oBlock.querySelector('code[class]')) fnUnsupported();
                    const sText = oBlock.textContent;
                    if (sText.split('\n').some(sLine => sLine.startsWith('```'))) fnUnsupported();
                    aShape.push('pre');
                    return '```\n' + sText + '\n```';
                }
                if (sTag === 'blockquote') {
                    const sText = oBlock.childElementCount === 1 && oBlock.firstElementChild.tagName === 'P'
                        ? fnInline(oBlock.firstElementChild) : fnInline(oBlock);
                    if (sText.includes('\n')) fnUnsupported();
                    if (!sText) return '';
                    aShape.push('quote');
                    return '> ' + sText;
                }
                if (sTag === 'ul' || sTag === 'ol') {
                    if (oBlock.getAttribute('start') && oBlock.getAttribute('start') !== '1') fnUnsupported();
                    return Array.from(oBlock.children, (oItem) => {
                        const oTaskBody = oItem.querySelector(':scope > div');
                        const oBody = oTaskBody ?? oItem;
                        const oP = oBody.querySelector(':scope > p');
                        if (oBody.querySelector('ul,ol,table,pre,blockquote') || oBody.querySelectorAll('p').length > 1) fnUnsupported();
                        const oCheck = oItem.querySelector('input[type=checkbox]');
                        let sMarker = sTag === 'ol' ? '1. ' : '- ';
                        if (oItem.getAttribute('data-type') === 'taskItem' || oCheck) {
                            const bChecked = oItem.getAttribute('data-checked') === 'true' || oCheck?.checked;
                            sMarker = bChecked ? '- [x] ' : '- [ ] ';
                        }
                        const sText = fnInline(oP ?? oBody);
                        if (sText.includes('\n')) fnUnsupported();
                        aShape.push(sMarker);
                        return sMarker + sText;
                    }).join('\n');
                }
                if (sTag === 'table') {
                    const aRows = Array.from(oBlock.rows, (oRow, nRow) => {
                        const aCells = Array.from(oRow.cells, oCell => {
                            if (oCell.colSpan !== 1 || oCell.rowSpan !== 1 || oCell.children.length > 1 ||
                                oCell.tagName !== (nRow === 0 ? 'TH' : 'TD')) fnUnsupported();
                            const sCell = fnInline(oCell.querySelector(':scope > p') ?? oCell);
                            if (/[|\n]/.test(sCell)) fnUnsupported();
                            return sCell;
                        });
                        if (!aCells.length) fnUnsupported();
                        aShape.push('row' + aCells.length);
                        return aCells;
                    });
                    if (!aRows.length || aRows.some(aRow => aRow.length !== aRows[0].length)) fnUnsupported();
                    aRows.splice(1, 0, aRows[0].map(() => '---'));
                    return aRows.map(aRow => '| ' + aRow.join(' | ') + ' |').join('\n');
                }
                return fnUnsupported();
            }).filter(Boolean).join('\n\n');
            return { source: fnBlocks(oRoot), shape: JSON.stringify(aShape) };
        };

        /** Ověří, že render Wiki zachová zápis i význam změny před přijetím editace. */
        const fnRead = (sHtml) => {
            const oTemplate = document.createElement('template');
            oTemplate.innerHTML = sHtml;
            const oEdited = fnConvert(oTemplate.content);
            const oRoundTrip = fnConvert(fnToDom(oEdited.source));
            if (oEdited.source !== oRoundTrip.source || oEdited.shape !== oRoundTrip.shape) fnUnsupported();
            return oEdited.source;
        };

        return {
            read: fnRead,
            load(sSource) {
                let bCode = false;
                for (const sLine of sSource.split(/\r?\n/)) {
                    if (sLine.startsWith('```')) {
                        if (sLine !== '```') fnUnsupported();
                        bCode = !bCode;
                        continue;
                    }
                    if (!bCode && (/ {2}$/.test(sLine) || /^ *\|(?: *:?-{3,}:? *\|)+ *$/.test(sLine) && sLine.includes(':'))) fnUnsupported();
                    if (!bCode && (/^(?:\t| {2,})\S|^#{4,6}\s|^\s*\[[^\]]+\]:|\\[\\`*_[\]<>]|<\/?(?!u\b|mark\b)[a-z!]/i).test(sLine)) fnUnsupported();
                }
                if (bCode) fnUnsupported();

                for (const oMatch of sSource.matchAll(/(?<!!)\[[^\]\n]+\]\(([^)\s]+)\)/g)) {
                    const sLink = oMatch[1];
                    let sAbsolute;
                    try { sAbsolute = new URL(sLink, location.href).href; } catch { fnUnsupported(); }
                    const sPrior = oOriginalLinks.get(sAbsolute);
                    if (sPrior && sPrior !== sLink) fnUnsupported();
                    oOriginalLinks.set(sAbsolute, sLink);
                }
                const oFragment = fnToDom(sSource);
                for (const oList of oFragment.querySelectorAll('ul')) {
                    const aItems = Array.from(oList.children);
                    const aChecks = aItems.map(oItem => oItem.querySelector(':scope > input[type=checkbox]'));
                    if (!aChecks.some(Boolean)) continue;
                    if (aChecks.some(oCheck => !oCheck)) fnUnsupported();
                    oList.dataset.type = 'taskList';
                    aItems.forEach((oItem, nIndex) => {
                        oItem.dataset.type = 'taskItem';
                        oItem.dataset.checked = String(aChecks[nIndex].checked);
                        aChecks[nIndex].remove();
                    });
                }
                const oTemplate = document.createElement('template');
                oTemplate.content.append(oFragment);
                return { html: oTemplate.innerHTML, canonical: fnConvert(oTemplate.content).source };
            },
        };
    };
})();
