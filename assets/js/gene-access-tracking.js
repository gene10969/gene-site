(function () {
  "use strict";

  if (window.geneMeasurementPolicy) startAccessTracking();
  else window.addEventListener("gene:measurement-ready", startAccessTracking, { once: true });

  function startAccessTracking() {
    const policy = window.geneMeasurementPolicy;
    if (!policy?.allowsMeasurement() || window.__geneAccessTrackingStarted) return;

    const pages = new Map([
      ["/", "index.html"],
      ["/access.html", "access.html"],
      ["/menu.html", "menu.html"],
      ["/symptoms.html", "symptoms.html"],
      ["/faq.html", "faq.html"],
      ["/voice.html", "voice.html"],
      ["/atopic.html", "atopic.html"],
      ["/case1.html", "case1.html"],
      ["/case2.html", "case2.html"],
      ["/case3.html", "case3.html"],
      ["/nobodys-home.html", "nobodys-home.html"]
    ]);
    const page = pages.get(location.pathname);
    if (!page) return;
    window.__geneAccessTrackingStarted = true;

    const endpoint = "https://script.google.com/macros/s/AKfycbyzDrbDgk6Hqkl8n-0PToOPC5oisxZscgAZupO_Gqjm3YLYhvQanuuvtp7leo2RmwLk/exec";
    const oneHour = 60 * 60 * 1000;
    const legacyPrefix = {
      "index.html": "top_page",
      "nobodys-home.html": "nobodys_home"
    }[page] ?? page.replace(/[^a-z0-9_-]/gi, "_");
    const lastAttemptKey = legacyPrefix + "_notify_last_sent";
    const attemptStateKey = lastAttemptKey + "_attempt_v1";

    function isRecent(then, now) {
      return Number.isFinite(then) && then > 0 && now - then < oneHour;
    }

    function reserve(now) {
      if (!policy.allowsMeasurement()) return null;
      if (isRecent(Number(localStorage.getItem(lastAttemptKey)), now)) return null;
      // The old key is also read by older deployments. It records an attempt, not success.
      localStorage.setItem(lastAttemptKey, String(now));
      localStorage.setItem(attemptStateKey, JSON.stringify({ at: now, state: "reserved" }));
      return now;
    }

    function reserveWithIndexedDB() {
      // A single read-write transaction serializes tabs when Web Locks is unavailable.
      return new Promise((resolve, reject) => {
        const request = indexedDB.open("gene-access-attempts", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("pages");
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error("Access attempt storage is blocked"));
        request.onsuccess = () => {
          const db = request.result;
          let claimed = null;
          let tx;
          try {
            tx = db.transaction("pages", "readwrite");
          } catch (error) {
            db.close();
            reject(error);
            return;
          }
          const store = tx.objectStore("pages");
          const read = store.get(page);
          read.onsuccess = () => {
            try {
              const now = Date.now();
              if (isRecent(read.result, now)) return;
              claimed = reserve(now);
              if (claimed !== null) store.put(claimed, page);
            } catch {
              tx.abort();
            }
          };
          tx.onabort = () => { db.close(); reject(tx.error); };
          tx.oncomplete = () => { db.close(); resolve(claimed); };
        };
      });
    }

    function updateState(at, state, httpStatus) {
      try {
        if (localStorage.getItem(lastAttemptKey) !== String(at)) return;
        const record = { at, state };
        if (httpStatus !== undefined) record.httpStatus = httpStatus;
        localStorage.setItem(attemptStateKey, JSON.stringify(record));
      } catch {
        // Storage may become unavailable while the request is pending.
      }
    }

    function describeDevice() {
      const ua = navigator.userAgent;
      const tablet = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ||
        (/Android/.test(ua) && !/Mobile/.test(ua));
      let os = "Other OS";
      if (/iPad|iPhone|iPod/.test(ua) || (tablet && /Macintosh/.test(ua))) os = "iOS/iPadOS";
      else if (/Android/.test(ua)) os = "Android";
      else if (/Windows/.test(ua)) os = "Windows";
      else if (/CrOS/.test(ua)) os = "ChromeOS";
      else if (/Macintosh|Mac OS/.test(ua)) os = "macOS";
      else if (/Linux/.test(ua)) os = "Linux";

      let browser = "Other browser";
      if (/Edg(?:e|A|iOS)?\//.test(ua)) browser = "Edge";
      else if (/OPR\/|Opera/.test(ua)) browser = "Opera";
      else if (/SamsungBrowser/.test(ua)) browser = "Samsung Internet";
      else if (/Firefox|FxiOS/.test(ua)) browser = "Firefox";
      else if (/Chrome|CriOS/.test(ua)) browser = "Chrome";
      else if (/Safari/.test(ua)) browser = "Safari";

      const deviceType = tablet ? "Tablet" : /Mobile|Android|iPhone|iPod/i.test(ua) ? "Mobile" : "Desktop";
      return [os, browser, deviceType].join(" / ");
    }

    function describeReferrer() {
      const referrer = policy.referral();
      if (referrer.type === "internal") return "サイト内";
      if (referrer.type === "external") return referrer.origin || "外部サイト";
      return "直接アクセス / 不明";
    }

    async function sendAttempt(at) {
      if (at === null || !policy.allowsMeasurement()) return;

      updateState(at, "attempted");
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          keepalive: true,
          // GAS v6 reads e.postData.contents. A string body retains the legacy content type.
          body: JSON.stringify({
            page,
            url: policy.origin + location.pathname,
            referrer: describeReferrer(),
            userAgent: describeDevice(),
            internal: false
          })
        });
        if (response.type === "opaque" || response.type === "opaqueredirect") {
          updateState(at, "result_unknown");
        } else {
          // A readable 2xx is an HTTP observation, not a verified Sheet row or Discord post.
          updateState(at, response.ok ? "http_response_unverified" : "http_error", response.status);
        }
      } catch {
        // The POST may have been delivered even if CORS or a redirect hides the result.
        updateState(at, "result_unknown");
      }
    }

    async function trackAccess() {
      try {
        if (navigator.locks?.request) {
          await navigator.locks.request("gene-access:" + page, () => {
            // Start the keepalive request as soon as the reservation is made.
            // The lock is released immediately, while the response is pending.
            void sendAttempt(reserve(Date.now()));
          });
        } else {
          void sendAttempt(await reserveWithIndexedDB());
        }
      } catch {
        // With no reliable reservation, leave the visit unmeasured.
      }
    }

    void trackAccess();
  }
})();
