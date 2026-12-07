import { readCatalog, filterMedications, filterOptions, comparisonRows, toggleComparison, indicationStatus } from './catalog.mjs';

const el = (id) => document.getElementById(id);
const filters = ['query', 'indication', 'effect', 'level'];
const node = (tag, content, className) => {
  const item = document.createElement(tag);
  if (content) item.textContent = content;
  if (className) item.className = className;
  return item;
};
let records = [];
let selected = [];
let loadState = 'loading';

const fillSelect = (id, values, empty) => {
  const select = el(id);
  const current = select.value;
  select.replaceChildren(new Option(empty, ''), ...values.map((value) => new Option(value, value)));
  if (values.includes(current)) select.value = current;
};
function fillOptions() {
  const {indications, effects, levels} = filterOptions(records, el('effect').value);
  fillSelect('indication', indications, 'Any verified indication');
  fillSelect('effect', effects, 'Any adverse effect');
  fillSelect('level', levels, 'Any documented category');
  el('level').disabled = !levels.length;
}
function evidenceLink(entry) {
  const link = node('a', 'Source', 'source');
  link.href = entry.sourceUrl;
  link.setAttribute('aria-label', 'Source for ' + entry.label);
  return link;
}
function evidenceTag(entry) {
  const meta = node('small', '', 'subline');
  meta.append(evidenceLink(entry), ' · ' + entry.evidenceType + ' · verified ' + entry.verifiedOn);
  return meta;
}
function renderIndications(record) {
  if (!record.indications.length) return node('p', 'Unknown in this catalog.', 'helper');
  const list = node('ul');
  for (const entry of record.indications) {
    const item = node('li');
    item.append(entry.label + ' ', node('span', indicationStatus(entry.status), 'badge'));
    if (typeof entry.rationale === 'string' && entry.rationale.trim()) item.append(node('p', entry.rationale, 'subline'));
    item.append(node('br'), evidenceTag(entry));
    list.append(item);
  }
  return list;
}
function renderEffects(record, compare) {
  const entries = compare ? record.comparisonEffects :
    filterOptions([record]).effects.map((label) => ({label, evidence: record.effects.filter((e) => e.label === label)}));
  if (!entries.length) return node('p', 'Unknown in this catalog.', 'helper');
  const list = node('ul');
  for (const {label, evidence} of entries) {
    const item = node('li');
    if (!evidence.length) item.append(label + ': unknown in this catalog');
    for (const entry of evidence) {
      if (item.childNodes.length) item.append(node('br'));
      item.append(label + ': ' + entry.level, node('br'), evidenceTag(entry));
    }
    list.append(item);
  }
  return list;
}
function changeComparison(id) {
  selected = toggleComparison(selected, id);
  render();
  el('results').querySelectorAll('button').forEach((button) => {
    if (button.dataset.compareId === id) button.focus();
  });
}
function card(record, compare = false) {
  const article = node('article', '', 'card');
  article.append(node('h3', record.name), node('p', [record.className, ...record.brands].join(' · '), 'subline'));
  article.append(node('h4', 'Indications'), renderIndications(record));
  article.append(node('h4', 'Adverse effects'), renderEffects(record, compare));
  if (!compare) {
    const chosen = selected.includes(record.id);
    const button = node('button', chosen ? 'Remove from comparison' : 'Add to comparison');
    button.type = 'button';
    button.dataset.compareId = record.id;
    button.setAttribute('aria-pressed', String(chosen));
    button.setAttribute('aria-label', (chosen ? 'Remove ' : 'Add ') + record.name + (chosen ? ' from comparison' : ' to comparison'));
    button.disabled = selected.length === 3 && !chosen;
    button.addEventListener('click', () => changeComparison(record.id));
    article.append(button);
  }
  return article;
}
function render() {
  const criteria = Object.fromEntries(filters.map((id) => [id, el(id).value]));
  const filtered = filterMedications(records, criteria);
  el('result-count').textContent = loadState === 'ready' ? filtered.length + ' found' : '';
  el('results').replaceChildren(...filtered.map((record) => card(record)));
  el('catalog-status').textContent = loadState === 'loading' ? 'Loading the evidence catalog…' :
    loadState === 'error' ? 'The evidence catalog could not be loaded. No medication results are available.' :
    !records.length ? 'No owner-reviewed medications are available yet. Draft records are intentionally hidden.' :
    !filtered.length ? 'No reviewed medication matches all selected filters. Try resetting the filters.' : '';
  el('clear-comparison').disabled = !selected.length;
  el('compare-status').textContent = selected.length ?
    selected.length + ' of 3 selected. ' + (selected.length === 1 ? 'Choose one or two more.' : 'Compare the evidence below.') :
    'Choose two or three medications to compare.';
  const comparison = comparisonRows(records, selected);
  const compare = el('compare-content');
  compare.classList.toggle('comparison-grid', comparison.length > 0);
  if (comparison.length) {
    compare.tabIndex = 0;
    compare.setAttribute('role', 'region');
  } else {
    compare.removeAttribute('tabindex');
    compare.removeAttribute('role');
  }
  compare.replaceChildren(...comparison.map((record) => card(record, true)));
}

el('query').addEventListener('input', render);
for (const id of filters.slice(1)) {
  el(id).addEventListener('change', () => {
    if (id === 'effect') { el('level').value = ''; fillOptions(); }
    render();
  });
}
el('reset').addEventListener('click', () => {
  for (const id of filters) el(id).value = '';
  fillOptions();
  render();
});
el('clear-comparison').addEventListener('click', () => {
  selected = [];
  render();
  el('query').focus();
});

try {
  const response = await fetch(new URL('../data/medications.json', import.meta.url), {credentials: 'omit'});
  if (!response.ok) throw new Error('Unable to load the catalog.');
  records = readCatalog(await response.json());
  loadState = 'ready';
} catch {
  loadState = 'error';
}
fillOptions();
render();
