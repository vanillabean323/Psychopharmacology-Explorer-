const isText = (value) => typeof value === 'string' && value.trim().length > 0;
export const key = (value) => isText(value) ? value.trim().normalize('NFKC').toLowerCase() : '';
const unique = (list) => [...new Set(list)];
const ordered = (list) => {
  const byKey = new Map();
  for (const label of list) {
    if (!byKey.has(key(label))) byKey.set(key(label), label.trim());
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
};
export const indicationGroup = (entry) => isText(entry.group) ? entry.group : entry.label;
const pharmacologyGroup = (entry) => isText(entry.target) ? entry.target : entry.label;
const inputs = (value) => Array.isArray(value) ? value : [];
const supportedStatuses = new Map([
  ['fda-approved', 'FDA-approved'], ['off-label', 'Off-label']
]);
const unknownLabels = new Set(['unknown', 'not reported', 'not verified', 'no data']);
const validEvidence = (entry) => {
  if (!entry || !isText(entry.label) || !isText(entry.evidenceType) || !isText(entry.sourceUrl)) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.verifiedOn ?? '')) return false;
  const date = new Date(entry.verifiedOn);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== entry.verifiedOn) return false;
  try { return new URL(entry.sourceUrl).protocol === 'https:'; } catch { return false; }
};
export function readCatalog(payload) {
  if (!Array.isArray(payload?.medications)) throw new TypeError('Invalid medication catalog.');
  const seen = new Set();
  return payload.medications.flatMap((record) => {
    if (!record || record.reviewStatus !== 'reviewed' || !isText(record.id) ||
        !isText(record.name) || !isText(record.className) || seen.has(record.id)) return [];
    const indications = inputs(record.indications).filter((entry) =>
      validEvidence(entry) && supportedStatuses.has(key(entry.status))
    );
    const effects = inputs(record.effects).filter((entry) =>
      validEvidence(entry) && isText(entry.level) && !unknownLabels.has(key(entry.level))
    );
    const pharmacology = inputs(record.pharmacology).filter((entry) =>
      validEvidence(entry) && isText(entry.category) && !unknownLabels.has(key(entry.category)) &&
      !unknownLabels.has(key(entry.label)) && !unknownLabels.has(key(entry.target))
    );
    // A named drug without usable reviewed evidence stays outside the results.
    if (!indications.length && !effects.length && !pharmacology.length) return [];
    seen.add(record.id);
    return [{...record, brands: inputs(record.brands).filter(isText), indications, effects, pharmacology}];
  }).sort((a, b) => a.name.localeCompare(b.name));
}

export function matchingIndications(record, indication = '', status = '') {
  return record.indications.filter((item) =>
    (!indication || key(indicationGroup(item)) === key(indication)) &&
    (!status || key(item.status) === key(status))
  );
}

export const matchingPharmacology = (record, category = '', target = '') =>
  record.pharmacology.filter((item) =>
    (!category || key(item.category) === key(category)) &&
    (!target || key(item.target) === key(target))
  );

export function filterMedications(records, {
  query = '', indication = '', status = '', className = '', effect = '', level = '',
  pharmacologyCategory = '', target = '',
} = {}) {
  const normalizedQuery = key(query).replace(/\s+/g, ' ');
  return records.filter((record) =>
    [record.name, ...record.brands, record.className].some((value) =>
      key(value).replace(/\s+/g, ' ').includes(normalizedQuery)) &&
    (!className || key(record.className) === key(className)) &&
    (!(indication || status) || matchingIndications(record, indication, status).length > 0) &&
    (!effect || record.effects.some((item) =>
      key(item.label) === key(effect) && (!level || key(item.level) === key(level)))) &&
    (!(pharmacologyCategory || target) || matchingPharmacology(record, pharmacologyCategory, target).length > 0)
  );
}

export function filterOptions(records, effect = '', pharmacologyCategory = '') {
  const effects = records.flatMap((r) => r.effects);
  const pharmacology = records.flatMap((r) => r.pharmacology);
  return {
    indications: ordered(records.flatMap((r) => r.indications.map(indicationGroup))),
    classes: ordered(records.map((r) => r.className)),
    effects: ordered(effects.map((e) => e.label)),
    levels: effect ? ordered(effects.filter((e) => key(e.label) === key(effect)).map((e) => e.level)) : [],
    pharmacologyCategories: ordered(pharmacology.map((entry) => entry.category)),
    targets: ordered(pharmacology.filter((entry) =>
      isText(entry.target) && (!pharmacologyCategory || key(entry.category) === key(pharmacologyCategory))
    ).map((entry) => entry.target)),
  };
}
export function toggleComparison(ids, id) {
  if (ids.includes(id)) return ids.filter((item) => item !== id);
  return ids.length < 3 ? [...ids, id] : ids;
}
export function selectedMedications(records, ids) {
  const byId = new Map(records.map((record) => [record.id, record]));
  return unique(ids).map((id) => byId.get(id)).filter(Boolean).slice(0, 3);
}

export function comparisonMatrix(medications, indication = '') {
  const groups = [
    {title: 'Indications', entries: (record) => matchingIndications(record, indication), label: indicationGroup},
    {title: 'Adverse effects', entries: (record) => record.effects, label: (entry) => entry.label},
    {title: 'Pharmacology', entries: (record) => record.pharmacology, label: pharmacologyGroup,
      category: (entry) => entry.category},
  ];
  const sections = groups.map(({title, entries, label, category}) => {
    const rows = new Map();
    medications.forEach((record, column) => {
      for (const entry of entries(record)) {
        const rowLabel = category ? [category(entry), label(entry)].join(' · ') : label(entry);
        const rowKey = JSON.stringify([key(category?.(entry)), key(label(entry))]);
        if (!rows.has(rowKey)) {
          rows.set(rowKey, {label: rowLabel, cells: medications.map(() => [])});
        }
        rows.get(rowKey).cells[column].push(entry);
      }
    });
    return {title, rows: [...rows.values()].sort((a, b) => a.label.localeCompare(b.label))};
  });
  return sections;
}
export const indicationStatus = (status) => supportedStatuses.get(key(status));
