(function () {
  "use strict";

  if (window.geneMeasurementPolicy) configureAnalytics();
  else window.addEventListener("gene:measurement-ready", configureAnalytics, { once: true });

  function configureAnalytics() {
    const policy = window.geneMeasurementPolicy;
    if (!policy?.allowsMeasurement() || window.__geneGa4Initialized) return;
    window.__geneGa4Initialized = true;

    const tagId = policy.measurementId;
    const secretPage = location.pathname === "/nobodys-home.html";
    // Select the canonical path without collecting the query string or fragment.
    const config = {
      page_location: policy.origin + location.pathname,
      page_referrer: policy.referral().origin
    };
    if (secretPage) {
      config.page_title = "Nobody's Home｜大阪 自律神経専門整体院 gene";
      config.page_path = location.pathname;
    }

    window.dataLayer = window.dataLayer || [];
    const pendingLimit = 64;
    window.gtag = window.gtag || function () {
      if (!window.__geneGa4TagLoaded && arguments[0] === "event" && window.dataLayer.length >= pendingLimit) return;
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", tagId, config);
    if (secretPage) {
      policy.sendEvent("secret_page_view", {
        event_category: "secret_page",
        event_label: "nobodys_home"
      });
    }

    const source = "https://www.googletagmanager.com/gtag/js?id=" + tagId;
    const preload = document.createElement("link");
    preload.rel = "preload";
    preload.as = "script";
    preload.referrerPolicy = "no-referrer";
    preload.href = source;
    // A script appended while the network is pending would delay window.load.
    // Fetch through a preload and execute only after its response is available.
    preload.addEventListener("load", () => {
      if (!policy.allowsMeasurement()) return;
      const script = document.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = source;
      script.addEventListener("load", () => { window.__geneGa4TagLoaded = true; }, { once: true });
      document.head.appendChild(script);
    }, { once: true });
    document.head.appendChild(preload);
  }
})();
