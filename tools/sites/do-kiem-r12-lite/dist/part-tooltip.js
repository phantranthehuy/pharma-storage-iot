const componentTooltip = document.querySelector('#component-tooltip');
const referencePattern = /\b(?:JP|TP|SW|[CDHJFLQRU])\d{3}\b/g;
let tooltipAnchor;

function annotateReferences(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            const skip = node.parentElement.closest('a, button, pre, textarea, svg, abbr, .location, summary');
            return skip ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        }
    });
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    for (const node of textNodes) {
        const references = [...node.data.matchAll(referencePattern)].filter(match => assemblyParts[match[0]]);
        if (!references.length) continue;
        const fragment = document.createDocumentFragment();
        let cursor = 0;
        for (const {0: ref, index} of references) {
            fragment.append(node.data.slice(cursor, index));
            const abbreviation = document.createElement('abbr');
            abbreviation.dataset.ref = ref;
            abbreviation.textContent = ref;
            fragment.append(abbreviation);
            cursor = index + ref.length;
        }
        fragment.append(node.data.slice(cursor));
        node.replaceWith(fragment);
    }
}

function showComponentTooltip(anchor) {
    const ref = anchor.dataset.ref;
    if (!assemblyParts[ref]) return;
    hideComponentTooltip();
    tooltipAnchor = anchor;
    componentTooltip.textContent = componentDescription(ref);
    anchor.setAttribute('aria-describedby', componentTooltip.id);
    componentTooltip.hidden = false;

    const marker = anchor.querySelector('.map-focus, .map-test, .map-part') || anchor;
    const bounds = marker.getBoundingClientRect();
    const width = componentTooltip.offsetWidth;
    const height = componentTooltip.offsetHeight;
    const x = Math.max(8, Math.min(bounds.left + bounds.width / 2 - width / 2, window.innerWidth - width - 8));
    const y = bounds.top - height - 8 >= 8 ? bounds.top - height - 8 : bounds.bottom + 8;
    componentTooltip.style.left = `${x}px`;
    componentTooltip.style.top = `${y}px`;
}

function hideComponentTooltip() {
    tooltipAnchor?.removeAttribute('aria-describedby');
    tooltipAnchor = null;
    componentTooltip.hidden = true;
}

document.addEventListener('pointerover', event => {
    const anchor = event.target.closest('[data-ref]');
    if (anchor && !anchor.contains(event.relatedTarget)) showComponentTooltip(anchor);
});
document.addEventListener('pointerout', event => {
    if (tooltipAnchor?.contains(event.target) && !tooltipAnchor?.contains(event.relatedTarget)) hideComponentTooltip();
});
document.addEventListener('focusin', event => {
    const anchor = event.target.closest('[data-ref]');
    if (anchor) showComponentTooltip(anchor);
});
document.addEventListener('focusout', event => {
    if (tooltipAnchor?.contains(event.target)) hideComponentTooltip();
});
document.addEventListener('click', event => {
    const abbreviation = event.target.closest('abbr[data-ref]');
    if (abbreviation) {
        event.preventDefault();
        if (abbreviation !== tooltipAnchor) showComponentTooltip(abbreviation);
    } else if (!event.target.closest('[data-ref]')) {
        hideComponentTooltip();
    }
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') hideComponentTooltip();
    const marker = event.target.closest('.map-symbol');
    if (marker && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        marker.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    }
});
window.addEventListener('scroll', hideComponentTooltip, {passive: true});
window.addEventListener('resize', hideComponentTooltip);
