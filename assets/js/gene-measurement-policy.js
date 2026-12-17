(function () {
  "use strict";

  if (window.geneMeasurementPolicy) return;

  const origin = "https://gene-seitai.com";
  const storageKey = "internalUser";
  const measurementId = "G-8KPJ55NQMT";
  const isProductionPage = location.origin === origin && location.pathname !== "/index.html";
  // An inaccessible or unrecognized storage value cannot authorize measurement.
  let resolvedPreference = isProductionPage;
  if (isProductionPage) {
    try {
      const preference = new URLSearchParams(location.search).get("internal");
      if (preference === "true") localStorage.setItem(storageKey, "true");
      if (preference === "false") localStorage.removeItem(storageKey);
    } catch {
      resolvedPreference = false;
    }
  }

  function allowsMeasurement() {
    if (!resolvedPreference) return false;
    try {
      return localStorage.getItem(storageKey) === null;
    } catch {
      return false;
    }
  }

  function referral() {
    if (!document.referrer) return { type: "direct", origin: "" };
    try {
      const referrer = new URL(document.referrer);
      if (!["https:", "http:"].includes(referrer.protocol)) return { type: "unknown", origin: "" };
      if (referrer.origin === origin) return { type: "internal", origin };
      // A bare IP or machine name is not a public referral domain.
      const host = referrer.hostname;
      if (!host.includes(".") || /^[\d.]+$/.test(host) || /\.(local|internal|localhost)$/.test(host)) {
        return { type: "external", origin: "" };
      }
      return { type: "external", origin: referrer.protocol + "//" + host };
    } catch {
      return { type: "unknown", origin: "" };
    }
  }

  function sendEvent(name, parameters) {
    if (!allowsMeasurement() || typeof window.gtag !== "function") return false;
    window.gtag("event", name, parameters);
    return true;
  }

  window.geneMeasurementPolicy = Object.freeze({
    origin,
    measurementId,
    allowsMeasurement,
    referral,
    sendEvent
  });

  if (isProductionPage) {
    const updateOptOut = () => { window["ga-disable-" + measurementId] = !allowsMeasurement(); };
    updateOptOut();
    window.addEventListener("storage", event => {
      if (event.key === null || event.key === storageKey) updateOptOut();
    });
    window.addEventListener("pageshow", updateOptOut);
  }

  window.dispatchEvent(new Event("gene:measurement-ready"));
})();
