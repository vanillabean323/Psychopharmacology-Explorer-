import {
  readCatalog, filterMedications, filterOptions, comparisonMatrix, toggleComparison,
  indicationStatus, matchingIndications, matchingPharmacology, selectedMedications,
} from './catalog.mjs';

const el = (id) => document.getElementById(id);
const basicFilters = ['query', 'indication', 'status'];
const advancedFilters = ['className', 'effect', 'level', 'pharmacologyCategory', 'target'];
const filters = [...basicFilters, ...advancedFilters];
const pageSize = 24;
const unknown = 'Unknown in this catalog';
const node = (tag, content, className) => {
  const item = document.createElement(tag);
  if (content) item.textContent = content;
  if (className) item.className = className;
  return item;
};

let records = [];
let selected = [];
let loadState = 'loading';
let shown = pageSize;

function fillSelect(id, values, empty) {
  const select = el(id);
  const current = select.value;
  select.replaceChildren(new Option(empty, ''), ...values.map((value) => new Option(value, value)));
  if (values.includes(current)) select.value = current;
}

function fillDependentOptions() {
  const {levels, targets} = filterOptions(records, el('effect').value, el('pharmacologyCategory').value);
  fillSelect('level', levels, 'Any documented category');
  fillSelect('target', targets, 'Any target');
  el('level').disabled = !levels.length;
  el('target').disabled = !targets.length;
}

function showClaim(entry) {
  const detail = node('details', '', 'claim');
  const summary = node('summary', entry.level ? entry.label + ' · ' + entry.level : entry.label);
  if (entry.category) summary.append(' ', node('span', entry.category, 'badge'));
  const status = indicationStatus(entry.status);
  if (status) summary.append(' ', node('span', status, 'badge'));
  const source = node('a', 'Source');
  source.href = entry.sourceUrl;
  source.setAttribute('aria-label', 'Source for ' + entry.label);
  const meta = node('p', '', 'subline');
  meta.append(source, ' · ' + entry.evidenceType + ' · verified ' + entry.verifiedOn);
  detail.append(summary);
  if (typeof entry.rationale === 'string' && entry.rationale.trim()) {
    detail.append(node('p', entry.rationale, 'subline'));
  }
  detail.append(meta);
  return detail;
}

function updateCompareButton(button) {
  const chosen = selected.includes(button.dataset.compareId);
  button.textContent = chosen ? 'Remove from comparison' : 'Add to comparison';
  button.setAttribute('aria-pressed', String(chosen));
  button.setAttribute('aria-label', (chosen ? 'Remove ' : 'Add ') + button.dataset.name +
    (chosen ? ' from comparison' : ' to comparison'));
  button.disabled = selected.length === 3 && !chosen;
}

function changeComparison(id) {
  selected = toggleComparison(selected, id);
  el('results').querySelectorAll('[data-compare-id]').forEach(updateCompareButton);
  renderComparison();
}

function card(record, criteria) {
  const article = node('article', '', 'card');
  article.append(node('h3', record.name), node('p', [record.className, ...record.brands].join(' · '), 'subline'));
  const matches = [
    ...(criteria.indication || criteria.status ? matchingIndications(record, criteria.indication, criteria.status) : []),
    ...(criteria.pharmacologyCategory || criteria.target ?
      matchingPharmacology(record, criteria.pharmacologyCategory, criteria.target) : []),
  ];
  if (matches.length) {
    const summary = node('div', '', 'matched-claims');
    summary.append(...matches.map(showClaim));
    article.append(summary);
  }
  const info = node('details', '', 'medication-evidence');
  info.append(node('summary', 'Medication evidence'));
  info.addEventListener('toggle', () => {
    if (!info.open || info.dataset.loaded) return;
    info.dataset.loaded = 'true';
    const sections = [
      ['Indications', record.indications],
      ['Adverse effects', record.effects],
      ['Pharmacology', record.pharmacology],
    ];
    for (const [title, entries] of sections) {
      info.append(node('h4', title));
      if (!entries.length) info.append(node('p', unknown, 'subline'));
      for (const entry of entries) info.append(showClaim(entry));
    }
  });
  const button = node('button');
  button.type = 'button';
  button.dataset.compareId = record.id;
  button.dataset.name = record.name;
  updateCompareButton(button);
  button.addEventListener('click', () => changeComparison(record.id));
  article.append(info, button);
  return article;
}

function renderResults(previous = 0) {
  const criteria = Object.fromEntries(filters.map((id) => [id, el(id).value]));
  const filtered = filterMedications(records, criteria);
  const active = advancedFilters.filter((id) => criteria[id]).length;
  el('active-filters').textContent = active ? '(' + active + ' active)' : '';
  el('result-count').textContent = loadState === 'ready' ? filtered.length + ' found' : '';
  const cards = filtered.slice(previous, shown).map((record) => card(record, criteria));
  if (previous) el('results').append(...cards);
  else el('results').replaceChildren(...cards);
  el('show-more').hidden = filtered.length <= shown;
  el('catalog-status').textContent = loadState === 'error' ?
    'The evidence catalog could not be loaded. No medication results are available.' :
    !records.length ? 'No owner-reviewed medications are available yet. Draft records are intentionally hidden.' :
    !filtered.length ? 'No reviewed medication matches all selected filters. Try resetting the filters.' : '';
}

function renderMatrix() {
  const medications = selectedMedications(records, selected);
  const sections = comparisonMatrix(medications, el('compare-indication').value);
  const table = node('table');
  const head = table.createTHead().insertRow();
  for (const label of ['Evidence', ...medications.map((r) => r.name)]) {
    const header = node('th', label);
    header.scope = 'col';
    head.append(header);
  }
  const classRow = table.createTBody().insertRow();
  const classHeading = node('th', 'Medication class');
  classHeading.scope = 'row';
  classRow.append(classHeading, ...medications.map((r) => node('td', r.className)));

  for (const {title, rows} of sections) {
    const body = table.createTBody();
    const section = node('th', title, 'matrix-section');
    section.scope = 'rowgroup';
    section.colSpan = medications.length + 1;
    body.insertRow().append(section);
    if (!rows.length) {
      const empty = body.insertRow().insertCell();
      empty.colSpan = medications.length + 1;
      empty.textContent = unknown;
    }
    for (const {label, cells} of rows) {
      const row = body.insertRow();
      const header = node('th', label);
      header.scope = 'row';
      row.append(header);
      for (const entries of cells) {
        const cell = row.insertCell();
        if (!entries.length) cell.append(node('span', unknown, 'subline'));
        for (const entry of entries) cell.append(showClaim(entry));
      }
    }
  }
  el('compare-content').replaceChildren(table);
}

function renderComparison() {
  const medications = selectedMedications(records, selected);
  const ready = medications.length >= 2;
  el('selection').hidden = !medications.length;
  el('compare').hidden = !ready;
  el('view-comparison').hidden = !ready;
  el('compare-status').textContent = medications.length === 1 ?
    '1 of 3 selected. Choose one or two more.' : medications.length + ' of 3 selected.';
  const list = el('selected-medications');
  list.replaceChildren(...medications.map(({id, name}) => {
    const item = node('li');
    const button = node('button', 'Remove', 'quiet');
    button.type = 'button';
    button.setAttribute('aria-label', 'Remove ' + name + ' from selection');
    button.addEventListener('click', () => {
      changeComparison(id);
      (list.querySelector('button') ?? el('query')).focus();
    });
    item.append(node('span', name), button);
    return item;
  }));
  fillSelect('compare-indication', filterOptions(medications).indications, 'All documented indications');
  if (ready) renderMatrix();
  else el('compare-content').replaceChildren();
}

function refreshResults() {
  shown = pageSize;
  renderResults();
}

el('query').addEventListener('input', refreshResults);
for (const id of filters.slice(1)) {
  el(id).addEventListener('change', () => {
    if (id === 'effect') el('level').value = '';
    if (id === 'effect' || id === 'pharmacologyCategory') fillDependentOptions();
    refreshResults();
  });
}
el('reset').addEventListener('click', () => {
  for (const id of filters) el(id).value = '';
  fillDependentOptions();
  refreshResults();
});
el('show-more').addEventListener('click', () => {
  const previous = shown;
  shown += pageSize;
  renderResults(previous);
  el('results').children[previous]?.querySelector('summary').focus();
});
el('clear-comparison').addEventListener('click', () => {
  selected = [];
  el('results').querySelectorAll('[data-compare-id]').forEach(updateCompareButton);
  renderComparison();
  el('query').focus();
});
el('compare-indication').addEventListener('change', renderMatrix);
el('view-comparison').addEventListener('click', () => el('compare-heading').focus());

try {
  const response = await fetch(new URL('../data/medications.json', import.meta.url), {credentials: 'omit'});
  if (!response.ok) throw new Error('Unable to load the catalog.');
  records = readCatalog(await response.json());
  loadState = 'ready';
} catch {
  loadState = 'error';
}

const options = filterOptions(records);
fillSelect('indication', options.indications, 'Any verified indication');
fillSelect('className', options.classes, 'Any class');
fillSelect('effect', options.effects, 'Any adverse effect');
fillSelect('pharmacologyCategory', options.pharmacologyCategories, 'Any category');
fillDependentOptions();
renderResults();
