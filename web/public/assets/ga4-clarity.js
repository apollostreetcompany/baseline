(() => {
  const GA4_ID = "G-4NNBY5G4EE";
  const CLARITY_ID = "zte03axmb7";
  const productionHosts = new Set(["trackbaseline.com", "www.trackbaseline.com"]);
  const privatePath = /^\/(?:admin|dashboard|auth|login|sign-in|api)(?:\/|$)/i;

  function permitted() {
    if (window.location.protocol !== "https:") return false;
    if (!productionHosts.has(window.location.hostname.toLowerCase())) return false;
    let pathname;
    try {
      pathname = decodeURIComponent(window.location.pathname);
    } catch {
      return false;
    }
    if (privatePath.test(pathname)) return false;
    const dnt = [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some((value) => {
      const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
      return normalized === "1" || normalized === "yes";
    });
    if (navigator.globalPrivacyControl === true || navigator.webdriver === true || dnt) return false;
    try {
      if (window.localStorage.getItem("asc-analytics-off") === "1") return false;
      const datafast = window.localStorage.getItem("datafast_ignore");
      if (datafast !== null && datafast !== "false") return false;
      return true;
    } catch {
      return false;
    }
  }

  function disable() {
    window[`ga-disable-${GA4_ID}`] = true;
    if (typeof window.clarity === "function") {
      try {
        window.clarity("consent", false);
        window.clarity("stop");
      } catch {
        // Ignore third-party queue errors when shutting down.
      }
    }
  }

  window.addEventListener?.("storage", () => {
    if (!permitted()) disable();
  });

  if (!permitted()) {
    disable();
    return;
  }

  window[`ga-disable-${GA4_ID}`] = false;

  if (!window.__baselineGa4Loaded) {
    window.__baselineGa4Loaded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    window.gtag = window.gtag || gtag;
    window.gtag("js", new Date());
    window.gtag("config", GA4_ID);
    const gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`;
    document.head.appendChild(gaScript);
  }

  if (!window.__baselineClarityLoaded) {
    window.__baselineClarityLoaded = true;
    window.clarity =
      window.clarity ||
      function clarityStub() {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
    const clarityScript = document.createElement("script");
    clarityScript.async = true;
    clarityScript.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
    document.head.appendChild(clarityScript);
  }
})();
