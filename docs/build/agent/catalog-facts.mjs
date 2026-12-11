import {
  catalogFactSources,
  openCatalogFactStore
} from "./chunks/chunk-CPPQENIS.mjs";
import {
  openReadonlySqliteDriver
} from "./chunks/chunk-KTCIRO7C.mjs";
import "./chunks/chunk-DL3R3HY5.mjs";
import "./chunks/chunk-FFFDM2S2.mjs";
import "./chunks/chunk-UW34FR44.mjs";
import "./chunks/chunk-HX24CL76.mjs";
import "./chunks/chunk-3RFJ5VP2.mjs";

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
