(function () {
  "use strict";

  var ACCESS_CODE = "CRETE-REVQW7";
  var UNLOCK_KEY = "crete-companion-unlocked";
  var INSTALL_KEY = "crete-companion-a2hs-dismissed";
  var CHECK_KEY = "crete-companion-checklist";
  var TABS = ["map", "guides", "offline", "checklist"];

  var CHECKLIST = [
    { id: "idp", label: "Carry your driving licence, and an International Driving Permit if your rental company asks for one." },
    { id: "offline-maps", label: "Download Google Maps offline areas for west, central, and east Crete while still on Wi-Fi." },
    { id: "companion", label: "Open this companion once online so it can save for offline reading." },
    { id: "car-photos", label: "Photograph the rental car at pickup, including existing marks." },
    { id: "auto-manual", label: "Confirm whether the booking is automatic or manual." },
    { id: "fuel", label: "Plan fuel before mountain roads or the long drive west." },
    { id: "cash", label: "Carry cash for village tavernas and small family places." },
    { id: "water", label: "Keep water in the car, especially on beach and mountain days." },
    { id: "almyrida", label: "If swimming at Almyrida, check the pin is Apokoronas, not Almyros." },
    { id: "late-night", label: "If you have raki or wine, skip driving — especially late at night." },
    { id: "return-photos", label: "Photograph the car again at return." }
  ];

  var OFFLINE_STEPS = [
    {
      title: "Install this companion",
      body: "On iPhone, open this page in Safari, tap Share, then Add to Home Screen. On Android Chrome, use the install prompt or the browser menu’s Install app / Add to Home Screen. Open it once while online so the guides and pin list can save."
    },
    {
      title: "Download a Google Maps offline area",
      body: "In the Google Maps app, tap your profile picture, then Offline maps, then Select your own map. Frame Crete — you can save west Crete and central/east Crete as two rectangles — so it covers Chania, Apokoronas, the southwest coast, Rethymno, Heraklion, Knossos, Elounda, and the south coast, then tap Download. Do this on Wi-Fi. This saves the base map and driving directions, not our custom pin notes."
    },
    {
      title: "Star the places you care about",
      body: "While online, search Google Maps for the beaches, tavernas, and villages you plan to visit and save them to a list, so you can still find them by name."
    },
    {
      title: "Keep this pin list as backup",
      body: "The Map & Pins tab keeps all 74 names, notes, and coordinates on the phone after the first online visit. Map tiles may go blank without signal; the list still works."
    },
    {
      title: "Optional offline map app",
      body: "You can also open the KML file included with your guide bundle in an offline map app such as Organic Maps or Maps.me. Otherwise, use this companion’s pin list plus a downloaded Google Maps area."
    },
    {
      title: "Check before you drive",
      body: "Offline maps expire and update from time to time. Recheck the download before the trip. Village roads can be slower than they look, and phone signal can drop in the mountains."
    }
  ];

  var state = {
    pins: [],
    layers: [],
    guides: [],
    query: "",
    layer: "all",
    tab: "map",
    guideId: "driving",
    map: null,
    markers: {},
    tileLayer: null
  };

  function $(id) { return document.getElementById(id); }

  function isUnlocked() {
    try { return localStorage.getItem(UNLOCK_KEY) === "1"; } catch (e) { return false; }
  }

  function setUnlocked() {
    try { localStorage.setItem(UNLOCK_KEY, "1"); } catch (e) {}
  }

  function queryUnlock() {
    var params = new URLSearchParams(window.location.search);
    var code = (params.get("code") || "").trim().toUpperCase();
    if (code && code === ACCESS_CODE) {
      setUnlocked();
      params.delete("code");
      var next = window.location.pathname + (params.toString() ? "?" + params.toString() : "") + window.location.hash;
      window.history.replaceState({}, "", next);
      return true;
    }
    return false;
  }

  function showApp() {
    $("gate").hidden = true;
    $("app").hidden = false;
    $("tabbar").hidden = false;
  }

  function showGate() {
    $("gate").hidden = false;
    $("app").hidden = true;
    $("tabbar").hidden = true;
    $("gate-code").focus();
  }

  function setupGate() {
    queryUnlock();
    if (isUnlocked()) {
      showApp();
      return true;
    }
    showGate();
    $("gate-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var value = ($("gate-code").value || "").trim().toUpperCase();
      if (value === ACCESS_CODE) {
        setUnlocked();
        $("gate-error").textContent = "";
        showApp();
        bootApp();
      } else {
        $("gate-error").textContent = "That code did not match. Check the code in your All-of-Crete Guide and try again.";
      }
    });
    return false;
  }

  function currentTab() {
    var hash = (location.hash || "#map").replace("#", "");
    return TABS.indexOf(hash) >= 0 ? hash : "map";
  }

  function setTab(tab) {
    state.tab = tab;
    TABS.forEach(function (id) {
      var panel = $("panel-" + id);
      if (panel) panel.hidden = id !== tab;
    });
    document.querySelectorAll("[data-tab]").forEach(function (btn) {
      btn.classList.toggle("is-on", btn.getAttribute("data-tab") === tab);
    });
    if (location.hash !== "#" + tab) history.replaceState({}, "", "#" + tab);
    if (tab === "map" && state.map) {
      setTimeout(function () { state.map.invalidateSize(); }, 50);
    }
  }

  function appleUrl(pin) {
    return "https://maps.apple.com/?ll=" + pin.lat + "," + pin.lng + "&q=" + encodeURIComponent(pin.name);
  }

  function googleUrl(pin) {
    return "https://www.google.com/maps/search/?api=1&query=" + pin.lat + "," + pin.lng;
  }

  function visitLabel(pin) {
    if (pin.visit === "earlier") return "Earlier visit";
    if (pin.extra) return "";
    return "Visited";
  }

  function filteredPins() {
    var q = state.query.trim().toLowerCase();
    return state.pins.filter(function (pin) {
      if (state.layer !== "all" && pin.layer !== state.layer) return false;
      if (!q) return true;
      return (pin.name + " " + pin.note + " " + pin.layerLabel).toLowerCase().indexOf(q) >= 0;
    });
  }

  function renderChips() {
    var row = $("layer-chips");
    var chips = [{ id: "all", label: "All layers" }].concat(state.layers);
    row.innerHTML = chips.map(function (chip) {
      return '<button type="button" class="chip' + (state.layer === chip.id ? " is-on" : "") + '" data-layer="' + chip.id + '">' + chip.label + "</button>";
    }).join("");
  }

  function renderPins() {
    var pins = filteredPins();
    var list = $("pin-list");
    if (!pins.length) {
      list.innerHTML = '<div class="empty">No pins match that search.</div>';
    } else {
      list.innerHTML = pins.map(function (pin) {
        var badges = '<span class="badge layer">' + pin.layerLabel + "</span>";
        if (pin.top10) badges += '<span class="badge top10">Top 10</span>';
        if (pin.extra) { /* listed place: layer badge only */ }
        else if (pin.visit === "earlier") badges += '<span class="badge earlier">Earlier visit</span>';
        else badges += '<span class="badge visited">Visited</span>';
        return (
          '<article class="pin-card" id="pin-' + pin.id + '">' +
            "<h3>" + escapeHtml(pin.name) + "</h3>" +
            '<div class="meta">' + badges + "</div>" +
            "<p>" + escapeHtml(pin.note) + "</p>" +
            '<p class="coords">' + pin.lat.toFixed(5) + ", " + pin.lng.toFixed(5) + "</p>" +
            '<div class="map-actions">' +
              '<a href="' + googleUrl(pin) + '" target="_blank" rel="noopener">Google Maps</a>' +
              '<a class="apple" href="' + appleUrl(pin) + '" target="_blank" rel="noopener">Apple Maps</a>' +
            "</div>" +
          "</article>"
        );
      }).join("");
    }
    updateMarkers(pins);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function markerClass(pin) {
    if (pin.extra) return "extra";
    if (pin.visit === "earlier") return "earlier";
    return "visited";
  }

  function initMap() {
    if (state.map || typeof L === "undefined") return;
    state.map = L.map("map", { scrollWheelZoom: false }).setView([35.42, 24.0], 9);
    state.tileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: "&copy; OpenStreetMap"
    });
    state.tileLayer.on("tileerror", function () {
      $("offline-note").hidden = false;
    });
    syncTiles();
    state.pins.forEach(function (pin) {
      var icon = L.divIcon({
        className: "",
        html: '<div class="pin-dot ' + markerClass(pin) + '"></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
      var marker = L.marker([pin.lat, pin.lng], { icon: icon, title: pin.name }).addTo(state.map);
      marker.bindPopup(
        "<strong>" + escapeHtml(pin.name) + "</strong><br>" +
        (visitLabel(pin) ? escapeHtml(visitLabel(pin)) + " · " : "") + escapeHtml(pin.layerLabel)
      );
      marker.on("click", function () {
        var card = $("pin-" + pin.id);
        if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      state.markers[pin.id] = marker;
    });
  }

  function updateMarkers(visible) {
    if (!state.map) return;
    var ids = {};
    visible.forEach(function (pin) { ids[pin.id] = true; });
    state.pins.forEach(function (pin) {
      var marker = state.markers[pin.id];
      if (!marker) return;
      if (ids[pin.id]) {
        if (!state.map.hasLayer(marker)) marker.addTo(state.map);
      } else if (state.map.hasLayer(marker)) {
        state.map.removeLayer(marker);
      }
    });
    if (visible.length) {
      var bounds = L.latLngBounds(visible.map(function (pin) { return [pin.lat, pin.lng]; }));
      state.map.fitBounds(bounds.pad(0.12));
    }
  }

  function renderGuides() {
    $("guide-nav").innerHTML = state.guides.map(function (guide) {
      return '<button type="button" data-guide="' + guide.id + '"' + (state.guideId === guide.id ? ' class="is-on"' : "") + ">" + escapeHtml(guide.title) + "</button>";
    }).join("");
    var guide = state.guides.filter(function (g) { return g.id === state.guideId; })[0] || state.guides[0];
    if (!guide) return;
    var html = '<p class="kicker">' + escapeHtml(guide.kicker) + "</p>";
    html += "<h3 class=\"plan-title\" style=\"margin-top:0\">" + escapeHtml(guide.title) + "</h3>";
    html += '<p class="lede">' + escapeHtml(guide.summary) + "</p>";
    if (guide.cards) {
      html += '<div class="stack">' + guide.cards.map(function (card) {
        return '<article class="guide-card"><h3>' + escapeHtml(card.title) + "</h3><p>" + escapeHtml(card.body) + "</p></article>";
      }).join("") + "</div>";
    }
    if (guide.plans) {
      guide.plans.forEach(function (plan) {
        html += '<h3 class="plan-title">' + escapeHtml(plan.title) + "</h3><div class=\"stack\">";
        html += plan.days.map(function (day) {
          return '<article class="day-card"><div class="meta"><span class="badge visited">' + escapeHtml(day.label) + "</span></div><h3>" + escapeHtml(day.day) + " · " + escapeHtml(day.title) + "</h3><p>" + escapeHtml(day.body) + "</p></article>";
        }).join("");
        html += "</div>";
      });
    }
    if (guide.notes) {
      html += '<div class="stack" style="margin-top:12px">' + guide.notes.map(function (note) {
        return '<article class="guide-card"><p>' + escapeHtml(note) + "</p></article>";
      }).join("") + "</div>";
    }
    if (guide.phrases) {
      html += '<article class="guide-card" style="margin-top:12px"><h3>Key Greek phrases</h3><table class="phrase-table">';
      html += guide.phrases.map(function (p) {
        return "<tr><td><div class=\"gk\">" + escapeHtml(p.greek) + "</div><div class=\"lat\">" + escapeHtml(p.latin) + "</div></td><td>" + escapeHtml(p.en) + "</td></tr>";
      }).join("");
      html += "</table></article>";
    }
    $("guide-body").innerHTML = html;
  }

  function renderOffline() {
    $("offline-steps").innerHTML = OFFLINE_STEPS.map(function (step) {
      return '<article class="step-card"><h3>' + escapeHtml(step.title) + "</h3><p>" + escapeHtml(step.body) + "</p></article>";
    }).join("");
  }

  function readChecks() {
    try { return JSON.parse(localStorage.getItem(CHECK_KEY) || "{}"); } catch (e) { return {}; }
  }

  function writeChecks(data) {
    try { localStorage.setItem(CHECK_KEY, JSON.stringify(data)); } catch (e) {}
  }

  function renderChecklist() {
    var saved = readChecks();
    var done = 0;
    $("check-list").innerHTML = CHECKLIST.map(function (item) {
      var on = !!saved[item.id];
      if (on) done += 1;
      return '<label class="check-item' + (on ? " is-done" : "") + '"><input type="checkbox" data-check="' + item.id + '"' + (on ? " checked" : "") + " /><span>" + escapeHtml(item.label) + "</span></label>";
    }).join("");
    $("check-progress").textContent = done + " of " + CHECKLIST.length + " done";
  }

  function setupInstallBanner() {
    var standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    var dismissed = false;
    try { dismissed = localStorage.getItem(INSTALL_KEY) === "1"; } catch (e) {}
    if (standalone || dismissed) return;
    var ua = navigator.userAgent || "";
    var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    $("install-copy").textContent = isIOS
      ? "In Safari, tap Share, then Add to Home Screen."
      : "In Chrome, open the menu and choose Install app or Add to Home Screen.";
    $("install-banner").hidden = false;
    $("install-dismiss").addEventListener("click", function () {
      $("install-banner").hidden = true;
      try { localStorage.setItem(INSTALL_KEY, "1"); } catch (e) {}
    });
  }

  function syncTiles() {
    if (!state.map || !state.tileLayer) return;
    if (navigator.onLine) {
      if (!state.map.hasLayer(state.tileLayer)) state.tileLayer.addTo(state.map);
    } else if (state.map.hasLayer(state.tileLayer)) {
      state.map.removeLayer(state.tileLayer);
    }
  }

  function setupOnlineNote() {
    function sync() {
      $("offline-note").hidden = navigator.onLine;
      syncTiles();
    }
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    sync();
  }

  function bindUi() {
    document.querySelectorAll("[data-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () { setTab(btn.getAttribute("data-tab")); });
    });
    window.addEventListener("hashchange", function () { setTab(currentTab()); });
    $("pin-search").addEventListener("input", function (e) {
      state.query = e.target.value || "";
      renderPins();
    });
    $("layer-chips").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-layer]");
      if (!btn) return;
      state.layer = btn.getAttribute("data-layer");
      renderChips();
      renderPins();
    });
    $("guide-nav").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-guide]");
      if (!btn) return;
      state.guideId = btn.getAttribute("data-guide");
      renderGuides();
    });
    $("check-list").addEventListener("change", function (e) {
      var input = e.target.closest("[data-check]");
      if (!input) return;
      var saved = readChecks();
      saved[input.getAttribute("data-check")] = input.checked;
      writeChecks(saved);
      renderChecklist();
    });
    $("check-reset").addEventListener("click", function () {
      writeChecks({});
      renderChecklist();
    });
  }

  function registerSw() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/crete-app/sw.js", { scope: "/crete-app/" }).catch(function () {});
  }

  function bootApp() {
    setupInstallBanner();
    setupOnlineNote();
    bindUi();
    renderOffline();
    renderChecklist();
    Promise.all([
      fetch("/crete-app/data/pins.json").then(function (r) { return r.json(); }),
      fetch("/crete-app/data/guides.json").then(function (r) { return r.json(); })
    ]).then(function (pair) {
      state.pins = pair[0].pins || [];
      state.layers = pair[0].layers || [];
      state.guides = pair[1].guides || [];
      renderChips();
      initMap();
      renderPins();
      renderGuides();
      setTab(currentTab());
    }).catch(function () {
      $("pin-list").innerHTML = '<div class="empty">Could not load pins. Reopen this page while online once, then try again.</div>';
    });
    registerSw();
  }

  registerSw();
  if (setupGate()) bootApp();
})();
