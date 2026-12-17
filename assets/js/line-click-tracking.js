(function () {
  "use strict";

  if (window.geneMeasurementPolicy) startLineTracking();
  else window.addEventListener("gene:measurement-ready", startLineTracking, { once: true });

  function startLineTracking() {
    // The check page has a separate, isolated event stream.
    const policy = window.geneMeasurementPolicy;
    if (!policy?.allowsMeasurement() || document.querySelector("[data-gene-check]")) return;
    if (window.__geneLineClickTrackingReady) return;
    window.__geneLineClickTrackingReady = true;

    const standardLink = "https://lin.ee/6bBKc67";
    const standardLabels = [
      "LINEで相談する",
      "LINEで相談・予約する",
      "LINE相談",
      "空き状況を見る"
    ];

    function lineDestination(link) {
      try {
        const url = new URL(link.href);
        if (url.protocol !== "https:") return null;
        if (url.hostname === "lin.ee" || url.hostname === "line.me" || url.hostname.endsWith(".line.me")) {
          return url.origin + url.pathname === standardLink ? standardLink : url.origin;
        }
      } catch {
        return null;
      }
      return null;
    }

    const explicitAreas = new Set(["home_hero", "home_first_visit"]);
    const earlyEvents = [];
    const earlyLimit = 32;
    const earlyLifetime = 10000;

    function detectLineArea(link, page) {
      if (explicitAreas.has(link.dataset.lineArea)) return link.dataset.lineArea;
      if (link.matches(".gene-global-header__line")) {
        return matchMedia("(min-width: 1051px)").matches ? "global_header" : "hamburger_menu";
      }
      if (link.matches(".gene-mobile-line, .line-nav")) return "mobile_bottom_nav";
      if (link.matches(".reserve-btn-sub")) return "fixed_reserve_button";
      if (link.matches(".gene-home-line")) return "home_hero";
      if (link.closest(".case-detail-links")) return "case_top_link";
      if (link.closest(".case-consult-card")) return "case_consult";
      if (link.closest(".case-cta")) return "case_cta";
      if (link.closest(".hamburger-menu")) return "hamburger_menu";
      if (link.closest(".footer-line, footer")) return "footer";
      if (link.closest(".cta, .line-cta, .reserve-section")) return "page_cta";
      if (link.matches(".top-cta-link")) return "home_page_cta";
      if (link.matches(".voice-cta-btn")) return "voice_page_cta";
      if (link.matches(".gene-journey-action")) {
        return page === "symptoms" ? "symptoms_first_visit" : "symptom_first_visit";
      }
      if (link.closest(".dizziness-links")) return "symptoms_top_link";
      if (link.matches(".map-open-btn.gene-cta-two-line") || link.closest(".atopic-case1-compare")) {
        return page === "atopic" ? "atopic_page_line_link" : "symptom_page_cta";
      }
      if (page.startsWith("case")) return "case_page_line_link";
      if (["menu", "access", "atopic"].includes(page)) return page + "_page_line_link";
      return "unknown_line_link";
    }

    function safeLabel(link) {
      const text = (link.innerText || link.textContent || "").replace(/\s/g, "");
      return standardLabels.find(label => text.startsWith(label)) || "LINE";
    }

    document.addEventListener("click", event => {
      if (!policy.allowsMeasurement()) return;
      const link = event.target?.closest?.("a[href]");
      if (!link || link.closest("[data-gene-check-result]")) return;
      const destination = lineDestination(link);
      if (!destination) return;

      const path = location.pathname;
      const page = path === "/" ? "index" : path.split("/").pop().replace(/\.html$/, "");
      const area = detectLineArea(link, page);
      const parameters = {
        send_to: policy.measurementId,
        event_category: "line",
        event_label: area,
        line_area: area,
        page_name: page,
        page_path: path,
        transport_type: "beacon"
      };
      if (window.__geneGa4TagLoaded) {
        parameters.link_text = safeLabel(link);
        parameters.link_url = destination;
      } else {
        if (earlyEvents.length >= earlyLimit) return;
        parameters.event_time_ms = Date.now();
        // Keep the same sanitized payload object in the tag's existing queue.
        // Never queue the anchor, its label, or its URL before the tag is ready.
        earlyEvents.push(parameters);
        window.setTimeout(() => {
          earlyEvents.splice(earlyEvents.indexOf(parameters), 1);
          if (window.__geneGa4TagLoaded || !Array.isArray(window.dataLayer)) return;
          const index = window.dataLayer.findIndex(entry => entry[0] === "event" && entry[2] === parameters);
          if (index !== -1) window.dataLayer.splice(index, 1);
        }, earlyLifetime);
      }
      policy.sendEvent("line_click", parameters);
    }, true);
  }
})();
