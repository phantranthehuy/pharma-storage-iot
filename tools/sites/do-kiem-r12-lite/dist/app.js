const esc = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const inline = value => esc(value)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

const checksKey = 'r12-checks-v1';
const notesKey = 'r12-notes-v1';
const checklistLine = /^(?:- \[ \] |- |\d+\. )(.*)/;
const assemblyDocument = 3;
const search = document.querySelector('#search');
const navigation = document.querySelector('#nav');
const sectionList = document.querySelector('#sections');

function loadSaved(key) {
    try {
        return JSON.parse(localStorage.getItem(key) || '{}') || {};
    } catch {
        return {};
    }
}

let state = loadSaved(checksKey);
let notes = loadSaved(notesKey);
function save(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        document.querySelector('#save-error').hidden = false;
    }
}

function parseSections(raw) {
    const sections = [{title: 'Tổng quan', lines: []}];
    for (const line of raw.split('\n')) {
        if (line.startsWith('## ')) sections.push({title: line.slice(3), lines: []});
        else if (!line.startsWith('# ')) sections.at(-1).lines.push(line);
    }
    return sections;
}

const all = documents.map(document => parseSections(document.text));
const checklist = all.flatMap((sections, doc) => sections.flatMap((section, stage) => {
    return section.lines.flatMap((line, index) => {
        const match = line.match(checklistLine);
        return match ? [{doc, stage, id: `${doc}-${stage}-${index}`, title: section.title, text: match[1]}] : [];
    });
}));

// Reuse the original document and line indices so saved measurements follow their steps.
const detailsByStage = [
    [[2, 0], [0, 0], [1, 0]],
    [[2, 1], [2, 2], [2, 3], [2, 4], [2, 6], [0, 1], [0, 5], [0, 6], [1, 1], [1, 2]],
    [[0, 2]],
    [[2, 7], [1, 3]],
    [],
    [],
    [],
    [[2, 5], [0, 8], [1, 4, 'Cảm biến và phao']],
    [[0, 3], [0, 7], [1, 4, 'Bơm và còi']],
    [[0, 4], [1, 4, 'LTE']],
    [[2, 8], [0, 9], [1, 5]]
].map(stage => stage.map(([doc, index, subsection]) => {
    const section = all[doc][index];
    const start = subsection ? section.lines.indexOf('### ' + subsection) + 1 : 0;
    const next = subsection ? section.lines.findIndex((line, i) => i >= start && line.startsWith('### ')) : -1;
    return {
        doc, index, start,
        title: subsection || (index ? section.title.replace(/^\d+\. /, '') : documents[doc].name),
        lines: section.lines.slice(start, next < 0 ? undefined : next)
    };
}));

function renderItem(text, id) {
    const checked = state[id] ? 'checked' : '';
    return `<div class="item">
        <input type="checkbox" id="c${id}" data-id="${id}" ${checked}>
        <div class="item-entry"><label for="c${id}">${inline(text)}</label>
        <textarea aria-label="Ghi số đo" data-note="${id}" placeholder="Ghi số đo, điều kiện thử hoặc tên ảnh…">${esc(notes[id] || '')}</textarea></div>
    </div>`;
}

function renderLines(lines, doc, stage, offset = 0) {
    const html = [];
    let index = 0;
    while (index < lines.length) {
        const line = lines[index];
        if (!line.trim()) {
            index++;
            continue;
        }
        if (line.startsWith('```')) {
            const code = [];
            index++;
            while (index < lines.length && !lines[index].startsWith('```')) code.push(lines[index++]);
            index++;
            html.push('<pre>' + esc(code.join('\n')) + '</pre>');
            continue;
        }
        if (line.startsWith('|')) {
            const rows = [];
            while (index < lines.length && lines[index].startsWith('|')) rows.push(lines[index++]);
            html.push('<div class="table"><table>' + rows
                .filter(row => !/^\|[\s:|-]+\|$/.test(row))
                .map((row, rowIndex) => {
                    const tag = rowIndex === 0 ? 'th' : 'td';
                    const cells = row.split('|').slice(1, -1);
                    return '<tr>' + cells.map(cell => `<${tag}>${inline(cell.trim())}</${tag}>`).join('') + '</tr>';
                }).join('') + '</table></div>');
            continue;
        }
        if (line.startsWith('### ')) {
            html.push('<h4>' + inline(line.slice(4)) + '</h4>');
        } else {
            const match = line.match(checklistLine);
            html.push(match ? renderItem(match[1], `${doc}-${stage}-${offset + index}`) : '<p>' + inline(line) + '</p>');
        }
        index++;
    }
    return html.join('');
}

function normalize(text) {
    return text.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}+/gu, '').replace(/đ/g, 'd');
}

const mainChecklist = checklist.filter(item => item.doc === assemblyDocument);

function sectionMatches(section, query) {
    return normalize(section.title + ' ' + section.lines.join(' ')).includes(query);
}

function render() {
    hideComponentTooltip();
    const query = normalize(search.value.trim());
    const sections = all[assemblyDocument];
    const matches = sections.map((section, index) => ({section, index})).filter(({section, index}) => {
        const stage = assemblyStages[index - 1];
        const refs = stage ? [...stage.parts, ...stage.probe] : [];
        return sectionMatches(section, query)
            || detailsByStage[index].some(detail => sectionMatches(detail, query))
            || refs.some(ref => normalize(componentDescription(ref)).includes(query));
    });
    navigation.innerHTML = matches.map(({section, index}) => `<a href="#s${index}">${inline(section.title)}</a>`).join('');
    sectionList.innerHTML = matches.map(({section, index}) => {
        const open = query || index <= 1 ? 'open' : '';
        const details = detailsByStage[index].map(detail => {
            const openDetail = query && sectionMatches(detail, query) ? 'open' : '';
            const visual = detail.doc === 2 && detail.index === 2 ? diagram(detail.title) : '';
            return `<details class="procedure-detail" ${openDetail}>
                <summary>${inline(detail.title)}</summary>
                ${visual}${renderLines(detail.lines, detail.doc, detail.index, detail.start)}
            </details>`;
        }).join('');
        return `<details class="section" id="s${index}" ${open}>
            <summary><div><h3>${inline(section.title)}</h3><small data-step-progress="${index}"></small></div></summary>
            <div class="body">${assemblyPanel(index)}${renderLines(section.lines, assemblyDocument, index)}
                ${details ? '<div class="procedure-details"><h4>Quy trình đo chi tiết</h4>' + details + '</div>' : ''}
            </div>
        </details>`;
    }).join('') || '<p>Không tìm thấy nội dung phù hợp.</p>';
    annotateReferences(sectionList);
    updateProgress();
    expandLinkedSection();
}

function updateProgress() {
    const count = mainChecklist.filter(item => state[item.id]).length;
    document.querySelector('#count').textContent = `${count} / ${mainChecklist.length}`;
    document.querySelector('#bar').style.width = (count / mainChecklist.length * 100) + '%';
    sectionList.querySelectorAll('[data-step-progress]').forEach(label => {
        const stageItems = mainChecklist.filter(item => item.stage === Number(label.dataset.stepProgress));
        label.textContent = stageItems.length
            ? `${stageItems.filter(item => state[item.id]).length}/${stageItems.length} mục đã đánh dấu` : '';
    });
}

function expandLinkedSection() {
    if (!/^#s\d+$/.test(location.hash)) return;
    const section = document.querySelector(location.hash);
    if (section) section.open = true;
}

function exportResults() {
    const rows = [['Tài liệu', 'Phần', 'Nội dung', 'Đã đánh dấu', 'Ghi chú']];
    checklist.forEach(item => rows.push([
        documents[item.doc].name, item.title, item.text,
        state[item.id] ? 'Đã làm' : 'Chưa đánh dấu', notes[item.id] || ''
    ]));
    function cell(value) {
        const safe = /^[\t\r\n]|^\s*[=+@-]/.test(value) ? "'" + value : value;
        return '"' + safe.replace(/"/g, '""') + '"';
    }
    const blob = new Blob(['\ufeff' + rows.map(row => row.map(cell).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'ket-qua-do-r12.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

document.addEventListener('click', event => {
    if (event.target.id === 'export') exportResults();
    if (event.target.id === 'reset' && confirm('Xóa toàn bộ dấu tích và ghi chú trên thiết bị này?')) {
        state = {};
        notes = {};
        save(checksKey, state);
        save(notesKey, notes);
        render();
    }
});

document.addEventListener('change', event => {
    if (!event.target.dataset.id) return;
    state[event.target.dataset.id] = event.target.checked;
    save(checksKey, state);
    updateProgress();
});

document.addEventListener('input', event => {
    if (event.target === search) render();
    const id = event.target.dataset.note;
    if (id) {
        notes[id] = event.target.value;
        save(notesKey, notes);
    }
});

let collapsedForPrint = [];
window.addEventListener('hashchange', expandLinkedSection);
window.addEventListener('beforeprint', () => {
    collapsedForPrint = [...sectionList.querySelectorAll('details.section:not([open])')];
    collapsedForPrint.forEach(section => { section.open = true; });
});
window.addEventListener('afterprint', () => {
    collapsedForPrint.forEach(section => { section.open = false; });
    collapsedForPrint = [];
});
render();
