import {
  openReadonlySqliteDriver
} from "./chunks/chunk-KTCIRO7C.mjs";
import "./chunks/chunk-DL3R3HY5.mjs";
import "./chunks/chunk-FFFDM2S2.mjs";
import "./chunks/chunk-UW34FR44.mjs";
import "./chunks/chunk-HX24CL76.mjs";
import "./chunks/chunk-3RFJ5VP2.mjs";

// skills/catalog-read/store.mjs
var catalogName = (value) => value.normalize("NFC").trim().toLowerCase().replace(/[’‘]/gu, "'").replace(/\s+/gu, " ");
function openCatalogFactStore(db, { source, revision } = {}) {
  const raw = Object.fromEntries(db.prepare("SELECT key, value FROM metadata").all().map((row) => [row.key, row.value]));
  if (raw.format !== "1" || raw.source !== source || raw.revision !== revision) throw Error("Unexpected catalog fact source");
  const named = db.prepare("SELECT e.* FROM alias a JOIN entity e ON e.id=a.entity WHERE a.normalized=? ORDER BY e.id LIMIT 17");
  const qualified = raw.scope && db.prepare("SELECT e.* FROM alias a JOIN qualifier q ON q.entity=a.entity AND q.value=? JOIN entity e ON e.id=a.entity WHERE a.normalized=? ORDER BY e.id LIMIT 17");
  const exact = db.prepare("SELECT e.* FROM alias a JOIN entity e ON e.id=a.entity WHERE a.normalized=? AND e.id=?");
  const exactScope = raw.scope && db.prepare("SELECT e.* FROM alias a JOIN qualifier q ON q.entity=a.entity AND q.value=? JOIN entity e ON e.id=a.entity WHERE a.normalized=? AND e.id=?");
  const scopeOf = raw.scope ? db.prepare("SELECT value FROM qualifier WHERE entity=?") : null;
  const fact = db.prepare("SELECT value FROM assertion WHERE entity=? AND field=?");
  const paths = JSON.parse(raw.paths);
  const origin = JSON.parse(raw.origin);
  const catalogCitation = Object.freeze({
    id: source,
    title: origin.title,
    source: origin.source,
    url: origin.base + paths[0].replace(/\/shards\/[^/]+$/u, "/inventory.sop"),
    sourceRevision: raw.revision,
    license: origin.license,
    licenseUrl: origin.licenseUrl
  });
  function citation(entity) {
    return {
      id: entity.id,
      title: origin.title,
      source: origin.source,
      url: origin.base + paths[entity.file] + "#L" + entity.line,
      sourceRevision: raw.revision,
      license: origin.license,
      licenseUrl: origin.licenseUrl
    };
  }
  return Object.freeze({
    accounting: Object.freeze(JSON.parse(raw.accounting)),
    catalogCitation,
    close: () => db.close(),
    lookup({ entity, attribute, scope, record } = {}, { signal } = {}) {
      signal?.throwIfAborted();
      if (typeof entity !== "string" || !entity.trim() || entity.length > 220 || typeof attribute !== "string" || !/^[a-z_]{1,48}$/u.test(attribute)) return { status: "unmatched" };
      if (record !== void 0 && (typeof record !== "string" || record.length > 80) || scope !== void 0 && (!qualified || typeof scope !== "string" || !scope.trim() || scope.length > 220)) return { status: "unmatched" };
      const name = catalogName(entity);
      const candidates = scope !== void 0 ? record !== void 0 ? exactScope.all(catalogName(scope), name, record) : qualified.all(catalogName(scope), name) : record !== void 0 ? exact.all(name, record) : named.all(name);
      if (!candidates.length) return { status: "not-found" };
      if (candidates.length === 17) return { status: "ambiguous", candidates: [] };
      if (candidates.length !== 1) return { status: "ambiguous", candidates: candidates.map((row) => ({
        id: row.id,
        name: row.name,
        disambiguator: row.disambiguator,
        scope: scopeOf?.get?.(row.id)?.value,
        citation: citation(row)
      })) };
      const [item] = candidates, evidence = citation(item);
      const value = fact.get(item.id, attribute);
      return {
        status: value ? "ok" : "unreported",
        entity: { id: item.id, name: item.name },
        attribute,
        ...value && { values: [{ value: JSON.parse(value.value), ...evidence }] },
        citations: [evidence]
      };
    }
  });
}

// skills/catalog-read/sources.mjs
var pantheon = Object.freeze({
  name: "pantheon-1",
  world: "k.biographies",
  type: "k.biographies.person",
  revision: "26e95b9365ab7f36dc3bf2ef333571f599d8436b",
  inventory: "5477fc844d57f3434838fd93667c41de4fdab31ff176db43163001d3321bfc7b",
  source: "pantheon-1 1.0",
  title: "Pantheon 1.0 \xB7 recorded biographies",
  license: "CC-BY-SA-4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  entities: 11341,
  identity: "page_id",
  aliases: [],
  disambiguator: ["occupation", "birth_year"],
  fields: ["birthplace", "birth_year", "occupation"]
});
var geonamesCities = Object.freeze({
  name: "geonames-cities",
  world: "k.city-records",
  type: "k.city-records.city",
  revision: "bd6f83a5cadcdf7596d4cf0377cd073598afd0ba",
  inventory: "f556cab47fba4d48d5de84251b165fa2f229d2c4fc1316b3342bf01e2b0aadbf",
  source: "geonames-cities 2026-12-10",
  title: "GeoNames cities15000, snapshot 2026-12-10",
  license: "CC-BY-4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  entities: 34272,
  identity: "geoname_id",
  aliases: ["ascii_name_source"],
  delimitedAliases: ["alternate_names_source"],
  scope: "country",
  disambiguator: ["country", "admin1_code_source", "feature_code_source"],
  fields: ["population", "country", "elevation", "timezone"]
});
var catalogFactSources = Object.freeze({ [pantheon.name]: pantheon, [geonamesCities.name]: geonamesCities });
var catalogFactPolicies = Object.freeze(["pantheon.sop", "geonames.sop"]);

// skills/catalog-read/browser.mjs
async function openBrowserCatalogFacts(options, source) {
  const driver = await openReadonlySqliteDriver({ ...options, maxDatabaseBytes: 32 * 1024 * 1024 });
  try {
    return openCatalogFactStore(driver, source);
  } catch (error) {
    driver.close();
    throw error;
  }
}
export {
  catalogFactSources,
  openBrowserCatalogFacts
};
