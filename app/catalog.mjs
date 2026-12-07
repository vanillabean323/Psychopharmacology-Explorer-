const isText = (value) => typeof value === 'string' && value.trim().length > 0;
export const key = (value) => isText(value) ? value.trim().normalize('NFKC').toLowerCase() : '';
const unique = (list) => [...new Set(list)];
const ordered = (list) => unique(list).sort((a, b) => a.localeCompare(b));
const indicationGroup = (entry) => isText(entry.group) ? entry.group : entry.label;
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
    // A named drug without any usable, reviewed evidence belongs outside the clinical results.
    if (!indications.length && !effects.length) return [];
    seen.add(record.id);
    return [{...record, brands: inputs(record.brands).filter(isText), indications, effects}];
  }).sort((a, b) => a.name.localeCompare(b.name));
}
export function filterMedications(records, {query = '', indication = '', effect = '', level = ''} = {}) {
  return records.filter((record) =>
    [record.name, ...record.brands, record.className].some((value) => key(value).includes(key(query).replace(/\s+/g, ' '))) &&
    (!indication || record.indications.some((item) => key(indicationGroup(item)) === key(indication))) &&
    (!effect || record.effects.some((item) =>
      key(item.label) === key(effect) && (!level || key(item.level) === key(level))))
  );
}
export function filterOptions(records, effect = '') {
  return {
    indications: ordered(records.flatMap((r) => r.indications.map(indicationGroup))),
    effects: ordered(records.flatMap((r) => r.effects.map((e) => e.label))),
    levels: effect ? ordered(records.flatMap((r) => r.effects.filter((e) => key(e.label) === key(effect)).map((e) => e.level))) : [],
  };
}
export function toggleComparison(ids, id) {
  if (ids.includes(id)) return ids.filter((item) => item !== id);
  return ids.length < 3 ? [...ids, id] : ids;
}
export function comparisonRows(records, ids) {
  const byId = new Map(records.map((r) => [r.id, r]));
  const chosen = unique(ids).slice(0, 3).map((id) => byId.get(id)).filter(Boolean);
  if (chosen.length < 2) return [];
  const effectLabels = filterOptions(chosen).effects;
  return chosen.map((record) => ({
    ...record,
    comparisonEffects: effectLabels.map((label) => ({
      label, evidence: record.effects.filter((effect) => key(effect.label) === key(label)),
    })),
  }));
}
export const indicationStatus = (status) => supportedStatuses.get(key(status));
