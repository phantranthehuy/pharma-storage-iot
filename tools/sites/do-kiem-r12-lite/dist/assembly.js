const {parts: assemblyParts, sheets: schematicSheets, stages: assemblyStages} = assemblyData;
const selectedAssemblyParts = new Map();

function assemblyPartType(ref) {
    const part = assemblyParts[ref];
    if (ref.startsWith('TP')) return 'Điểm đo trên bo';
    return {
        FIT: 'Theo BOM trên PCB',
        OPEN: 'Hàn header, để shunt mở lúc đầu',
        DNP: 'Để trống theo BOM mặc định',
        MECH: 'Lỗ cơ khí',
        OFF: 'Hàn trên dây phao, ngoài bo',
        TEMP: 'Tải thử rời, tháo sau khi đo'
    }[part.assembly];
}

function diagramAsset(file) {
    return 'so-do/' + encodeURIComponent(file);
}

function componentCode(ref) {
    return ref === 'J601-load' ? 'Tải giả J601' : ref;
}

function componentDescription(ref) {
    const {name, value} = assemblyParts[ref];
    return `${componentCode(ref)} · ${name} · ${value}`;
}

function diagramView(asset, size, bounds, marks, selected, kind) {
    const dimensions = bounds.join(' ');
    const dots = marks.map(({ref, location: [x, y], label, highlighted}) => {
        const active = ref === selected;
        const measure = ref.startsWith('TP');
        const dotClass = active ? 'map-focus' : measure ? 'map-test' : 'map-part';
        const labelArea = label && !active
            ? `<rect class="map-hit" x="${label[0] - ref.length * .85}" y="${label[1] - 1.1}" width="${ref.length * 1.7}" height="2.2"/>` : '';
        return `<g class="map-symbol${highlighted ? '' : ' map-other'}" data-ref="${ref}" role="button" tabindex="${highlighted ? '0' : '-1'}" aria-label="${esc(componentDescription(ref))}">
            ${labelArea}<circle class="map-hit" cx="${x}" cy="${y}" r="1.3"/>
            <circle class="${dotClass}" cx="${x}" cy="${y}" r="${active ? 1.65 : 0.65}"/>
        </g>`;
    }).join('');
    const active = marks.find(mark => mark.ref === selected);
    const label = active ? `<text class="map-label" x="${Math.min(active.location[0] + 2, bounds[0] + bounds[2] - 14)}" y="${Math.max(active.location[1] - 2, bounds[1] + 4)}">${selected}</text>` : '';
    return `<svg viewBox="${dimensions}" role="group" aria-label="${kind}"><image href="${diagramAsset(asset)}" width="${size[0]}" height="${size[1]}"/>${dots}${label}</svg>`;
}

function benchDiagram(ref) {
    if (ref === 'R509' || ref === 'R510') {
        return `<div class="bench"><strong>Ở đầu mỗi dây phao</strong><pre>J502/J503/J504 pin 1 ── R509 · 2,2 kΩ ──┬── tiếp điểm phao ──┬── pin 2
                                         └── R510 · 10 kΩ ───┘</pre></div>`;
    }
    if (ref === 'J601-load') {
        return `<div class="bench"><strong>Tải giả J601</strong><pre>J601 pin 1 (+) ── 24 Ω ≥2 W ── J601 pin 2 (âm đóng cắt)
  CH1 tip                           CH2 tip
              Mass cả hai → TP608 (GND)</pre></div>`;
    }
    return '';
}

function assemblyLocation(refs, ref) {
    const part = assemblyParts[ref];
    const sheet = schematicSheets[part.sheet];
    const highlighted = new Set([...refs, ref]);
    const allOnPCB = Object.entries(assemblyParts).flatMap(([code, item]) => {
        return item.board ? [{ref: code, location: item.board, highlighted: highlighted.has(code)}] : [];
    });
    const allOnSheet = Object.entries(assemblyParts).flatMap(([code, item]) => {
        if (item.sheet !== part.sheet || !item.schematic) return [];
        return [{ref: code, location: item.schematic, label: item.schematicLabel, highlighted: highlighted.has(code)}];
    });
    const links = [`<a href="${diagramAsset('pcb-mat-truoc.svg')}" target="_blank" rel="noopener">Mở PCB gốc</a>`];
    let schematic = '';
    if (sheet && part.schematic) {
        const [x, y] = part.schematic;
        const crop = [Math.max(0, Math.min(x - 40, sheet.size[0] - 80)), Math.max(0, Math.min(y - 26, sheet.size[1] - 52)), 80, 52];
        schematic = `<figure><figcaption>Sơ đồ nguyên lý quanh ${ref}</figcaption>${diagramView(sheet.image, sheet.size, crop, allOnSheet, ref, 'Sơ đồ nguyên lý quanh ' + ref)}</figure>`;
        links.push(`<a href="${diagramAsset(sheet.image)}" target="_blank" rel="noopener">Mở trang sơ đồ đầy đủ</a>`);
    }
    const pins = Object.entries(part.pins || {});
    const compactPins = pins.length > 12
        ? `<details><summary>Xem ${pins.length} chân theo netlist</summary>${pinDescription(pins)}</details>`
        : pinDescription(pins);
    return `<div class="location-title"><strong>${esc(componentCode(ref))}</strong><span>${esc(part.name)} · ${esc(part.value)}</span><span class="part-type">${assemblyPartType(ref)}</span></div>
        ${compactPins}${benchDiagram(ref)}
        <div class="map-pair"><figure><figcaption>PCB mặt trên · nhìn từ mặt linh kiện</figcaption>${diagramView('pcb-mat-truoc.svg', [97.9932, 97.9932], [0, 0, 98, 98], allOnPCB, ref, 'PCB mặt trên')}</figure>${schematic}</div>
        <div class="drawing-links">${links.join(' <span aria-hidden="true">·</span> ')}</div>`;
}

function pinDescription(pins) {
    return pins.length ? `<p class="pin-list">${pins.map(([pin, net]) => `<span><b>Chân ${esc(pin)}</b> ${esc(net)}</span>`).join('')}</p>` : '';
}

function assemblyPanel(sectionIndex) {
    const stage = assemblyStages[sectionIndex - 1];
    if (!stage) return `<p><a href="${diagramAsset(schematicSheets.overview.image)}" target="_blank" rel="noopener">Mở sơ đồ tổng thể KiCad</a></p>`;
    const refs = [...stage.parts, ...stage.probe];
    const ref = selectedAssemblyParts.get(sectionIndex) || refs[0];
    const buttons = list => list.map(code => `<button type="button" data-ref="${code}" aria-pressed="${ref === code}"><b>${componentCode(code)}</b><span>${esc(assemblyParts[code].value)}</span></button>`).join('');
    const partHeading = sectionIndex === 1 ? 'Vị trí kiểm hoặc chừa trống' : sectionIndex === 10 ? 'Điểm đối chiếu trên bo' : 'Linh kiện cần hàn ở chặng này';
    return `<div class="assembly-panel" data-stage="${sectionIndex}">
        <h4>${partHeading}</h4><div class="part-buttons">${buttons(stage.parts)}</div>
        ${stage.probe.length ? '<h4>Điểm đo và đồ gá cần đối chiếu</h4><div class="part-buttons">' + buttons(stage.probe) + '</div>' : ''}
        <div class="location" aria-live="polite">${assemblyLocation(refs, ref)}</div>
        ${sectionIndex === 7 ? '<div class="print-bench">' + benchDiagram('R509') + '</div>' : ''}
        ${sectionIndex === 8 ? '<div class="print-bench">' + benchDiagram('J601-load') + '</div>' : ''}
    </div>`;
}

document.addEventListener('click', event => {
    const button = event.target.closest('[data-ref]');
    if (!button || button.matches("abbr")) return;
    const panel = button.closest('[data-stage]');
    if (!panel) return;
    const sectionIndex = Number(panel.dataset.stage);
    const stage = assemblyStages[sectionIndex - 1];
    selectedAssemblyParts.set(sectionIndex, button.dataset.ref);
    panel.querySelectorAll('button[data-ref]').forEach(control => {
        control.setAttribute('aria-pressed', String(control.dataset.ref === button.dataset.ref));
    });
    hideComponentTooltip();
    panel.querySelector('.location').innerHTML = assemblyLocation([...stage.parts, ...stage.probe], button.dataset.ref);
    if (button.matches('.map-symbol')) panel.querySelector(`button[data-ref="${button.dataset.ref}"]`)?.focus({preventScroll: true});
});
