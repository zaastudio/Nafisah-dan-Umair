/* ==========================================================================
   App controller — config binding, page navigation, music, wishes UI.
   ========================================================================== */
(function () {
  "use strict";

  var cfg = window.WEDDING_CONFIG || {};
  var API = window.WishesAPI;
  var Anim = window.Anim;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ------------------------------------------------------------------ *
   * 1. Config → DOM
   * ------------------------------------------------------------------ */
  var DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  var MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  function formatIndonesianDate(iso) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(iso || "").trim());
    if (!m) return String(iso || "");
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    return DAYS[dt.getUTCDay()] + ", " + d + " " + MONTHS[mo - 1] + " " + y;
  }

  var dateText = cfg.weddingDateDisplay || formatIndonesianDate(cfg.weddingDate);

  var bindings = {
    bride: cfg.brideName,
    groom: cfg.groomName,
    date: dateText,
    greeting: cfg.greeting,
    eyebrow: cfg.eyebrow,
    openLabel: cfg.openButtonLabel,
    wishesHeading: cfg.wishesHeading,
    wishesIntro: cfg.wishesIntro,
  };
  $all("[data-bind]").forEach(function (el) {
    var v = bindings[el.getAttribute("data-bind")];
    if (typeof v === "string" && v.length) el.textContent = v;
  });

  document.title = "Pernikahan " + cfg.brideName + " & " + cfg.groomName;
  var metaDesc = $('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute("content", "Kami mengundang Anda ke pernikahan " + cfg.brideName + " & " + cfg.groomName + " — " + dateText + ".");
  var ogTitle = $('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", document.title);
  var ogDesc = $('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute("content", dateText + " — you are warmly invited.");

  /* ------------------------------------------------------------------ *
   * 2. Elements
   * ------------------------------------------------------------------ */
  var pageInvite = $("#page-invite");
  var pageWishes = $("#page-wishes");
  var openBtn = $("#open-invitation");
  var musicBtn = $("#music-btn");

  var form = $("#wish-form");
  var nameInput = $("#guest-name");
  var msgInput = $("#guest-message");
  var submitBtn = $("#submit-btn");
  var submitLabel = $(".btn-submit__label", submitBtn);
  var statusEl = $("#form-status");
  var countEl = $("#count-message");
  var listEl = $("#wish-list");
  var stateEl = $("#wish-state");
  var countBadge = $("#wish-count");
  var loadMoreBtn = $("#load-more");
  var titleEl = $("#wishes-title");

  var opened = false;

  /* ------------------------------------------------------------------ *
   * 3. Background music
   * ------------------------------------------------------------------ */
  var audio = null;
  var musicEnabled = !!(cfg.musicUrl && String(cfg.musicUrl).trim());

  function setMusicUI(playing) {
    musicBtn.classList.toggle("is-playing", playing);
    musicBtn.setAttribute("aria-pressed", String(playing));
    musicBtn.setAttribute("aria-label", playing ? "Jeda musik" : "Putar musik");
    musicBtn.title = playing ? "Jeda musik" : "Putar musik";
  }

  function markMusicUnavailable() {
    musicBtn.classList.add("is-unavailable");
    musicBtn.title = "File musik tidak ditemukan";
    setMusicUI(false);
  }

  function initAudio() {
    if (audio || !musicEnabled) return;
    audio = new Audio();
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = Math.min(1, Math.max(0, typeof cfg.musicVolume === "number" ? cfg.musicVolume : 0.55));
    audio.addEventListener("error", markMusicUnavailable);
    audio.addEventListener("playing", function () { setMusicUI(true); });
    audio.addEventListener("pause", function () { setMusicUI(false); });
    audio.src = cfg.musicUrl;
  }

  function startMusic() {
    if (!musicEnabled) return;
    initAudio();
    var p = audio.play();
    if (p && typeof p.catch === "function") p.catch(function () { setMusicUI(false); });
  }

  function toggleMusic() {
    if (!audio) { startMusic(); return; }
    if (audio.paused) {
      var p = audio.play();
      if (p && typeof p.catch === "function") p.catch(function () { markMusicUnavailable(); });
    } else {
      audio.pause();
    }
  }

  if (musicEnabled) musicBtn.addEventListener("click", toggleMusic);

  /* ------------------------------------------------------------------ *
   * 4. Navigation: Page 1 → Page 2
   * ------------------------------------------------------------------ */
  function openInvitation() {
    if (opened) return;
    opened = true;
    openBtn.disabled = true;

    // Must happen inside the click handler (browser autoplay policy)
    startMusic();
    if (musicEnabled) musicBtn.hidden = false;

    try { history.pushState({ page: "wishes" }, "", "#wishes"); } catch (e) { /* file:// etc. */ }

    Anim.showPage(pageWishes, pageInvite).then(function () {
      try { titleEl.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    });
    loadWishes(true);
  }

  openBtn.addEventListener("click", openInvitation);

  // Browser back/forward between the two pages
  window.addEventListener("popstate", function () {
    var wantWishes = location.hash === "#wishes";
    if (wantWishes && opened) Anim.showPage(pageWishes, pageInvite);
    else if (!wantWishes && pageWishes.classList.contains("is-active")) Anim.showPage(pageInvite, pageWishes);
  });
  // If the page is reloaded on #wishes, start from the opening page (music needs a click)
  if (location.hash === "#wishes") {
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ *
   * 5. Doa dan ucapan
   * ------------------------------------------------------------------ */
  var PAGE_SIZE = Math.max(5, Math.min(50, +cfg.wishesPageSize || 20));
  var state = { items: [], total: 0, loading: false, loaded: false };

  // Optional ?to=Guest%20Name prefills the name field (handy for WhatsApp links)
  try {
    var to = new URLSearchParams(location.search).get("to");
    if (to) nameInput.value = to.replace(/\s+/g, " ").trim().slice(0, API.LIMITS.nameMax);
  } catch (e) { /* ignore */ }

  function formatWhen(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "Baru saja";
    if (diff < 3600) return Math.floor(diff / 60) + " min ago";
    if (diff < 86400) return Math.floor(diff / 3600) + " hr ago";
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  function renderCard(w, idx, isNew) {
    var li = document.createElement("li");
    li.className = "wish reveal" + (isNew ? " wish--new" : "");
    li.style.setProperty("--i", String(idx % 6));

    var name = document.createElement("h4");
    name.className = "wish__name";
    name.textContent = w.name;

    var time = document.createElement("p");
    time.className = "wish__time";
    time.textContent = formatWhen(w.created_at);

    var msg = document.createElement("p");
    msg.className = "wish__msg";
    msg.textContent = w.message;

    li.appendChild(name);
    li.appendChild(time);
    li.appendChild(msg);
    return li;
  }

  function setBadge() {
    countBadge.textContent = state.total ? state.total + (state.total === 1 ? " wish" : " wishes") : "";
  }

  function skeletonHTML() {
    var s = '<div class="skeleton"><i></i><i></i><i></i></div>';
    return '<div class="skeleton-list" aria-hidden="true">' + s + s + s + "</div>" +
      '<p class="sr-only" style="position:absolute;left:-9999px">Loading wishes…</p>';
  }

  function stateBlock(kind, title, text, withRetry) {
    var wrap = document.createElement("div");
    wrap.className = "state state--" + kind;
    if (kind === "empty") {
      wrap.innerHTML =
        '<svg class="state__icon" viewBox="-30 -30 60 60" aria-hidden="true"><use href="#flower"/></svg>';
    }
    var t = document.createElement("p");
    t.className = "state__title";
    t.textContent = title;
    var p = document.createElement("p");
    p.className = "state__text";
    p.textContent = text;
    wrap.appendChild(t);
    wrap.appendChild(p);
    if (withRetry) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn-ghost";
      b.textContent = "Coba lagi";
      b.addEventListener("click", function () { loadWishes(true); });
      wrap.appendChild(b);
    }
    return wrap;
  }

  function showEmptyIfNeeded() {
    stateEl.innerHTML = "";
    if (state.loaded && state.items.length === 0) {
      stateEl.appendChild(stateBlock("empty", "Belum ada ucapan", "Jadilah yang pertama mengirim ucapan."));
    }
  }

  function updateLoadMore() {
    loadMoreBtn.hidden = !(state.loaded && state.items.length < state.total);
  }

  async function loadWishes(reset) {
    if (state.loading) return;
    state.loading = true;

    if (reset) {
      state.items = [];
      listEl.innerHTML = "";
      stateEl.innerHTML = skeletonHTML();
      loadMoreBtn.hidden = true;
    } else {
      loadMoreBtn.disabled = true;
      loadMoreBtn.textContent = "Loading…";
    }

    try {
      var res = await API.fetchWishes({ limit: PAGE_SIZE, offset: state.items.length });
      var startIdx = state.items.length;
      state.total = res.total;
      state.loaded = true;

      // Skip anything already shown (e.g. a wish just submitted by this visitor)
      var known = {};
      state.items.forEach(function (i) { known[i.id] = true; });
      var fresh = res.items.filter(function (i) { return !known[i.id]; });
      state.items = state.items.concat(fresh);

      var frag = document.createDocumentFragment();
      var cards = fresh.map(function (w, n) {
        var el = renderCard(w, startIdx + n, false);
        frag.appendChild(el);
        return el;
      });
      listEl.appendChild(frag);
      Anim.reveal(cards);

      setBadge();
      showEmptyIfNeeded();
    } catch (err) {
      if (reset) {
        stateEl.innerHTML = "";
        stateEl.appendChild(stateBlock("error", "Ucapan gagal dimuat", API.friendlyError(err, "fetch"), true));
      } else {
        showStatus("error", API.friendlyError(err, "fetch"));
      }
      if (window.console) console.error("[wishes] fetch failed:", err);
    } finally {
      state.loading = false;
      loadMoreBtn.disabled = false;
      loadMoreBtn.textContent = "Muat ucapan lainnya";
      updateLoadMore();
    }
  }

  loadMoreBtn.addEventListener("click", function () { loadWishes(false); });

  /* ---------------- Form ---------------- */
  function showStatus(kind, text) {
    statusEl.className = "form-status" + (kind ? " is-" + kind : "");
    statusEl.textContent = text || "";
  }

  function setFieldError(field, input, id, msg) {
    var wrap = $("#field-" + field);
    var out = $("#" + id);
    wrap.classList.toggle("has-error", !!msg);
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    out.textContent = msg || "";
  }

  function updateCounter() {
    countEl.textContent = msgInput.value.length + " / " + API.LIMITS.msgMax;
  }
  msgInput.addEventListener("input", function () {
    updateCounter();
    if (msgInput.value.trim()) setFieldError("message", msgInput, "err-message", "");
  });
  nameInput.addEventListener("input", function () {
    if (nameInput.value.trim()) setFieldError("name", nameInput, "err-name", "");
  });
  updateCounter();

  var COOLDOWN_MS = 8000;
  function cooldownLeft() {
    try {
      var last = +localStorage.getItem("wishLastSent") || 0;
      return Math.max(0, COOLDOWN_MS - (Date.now() - last));
    } catch (e) { return 0; }
  }
  function markSent() { try { localStorage.setItem("wishLastSent", String(Date.now())); } catch (e) { /* ignore */ } }

  function setSubmitting(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle("is-loading", on);
    submitBtn.setAttribute("aria-busy", String(on));
    if (on) submitLabel.textContent = "Sending…";
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (submitBtn.disabled) return;
    showStatus("", "");

    var v = API.validate(nameInput.value, msgInput.value);
    setFieldError("name", nameInput, "err-name", v.errors.name);
    setFieldError("message", msgInput, "err-message", v.errors.message);
    if (!v.ok) {
      (v.errors.name ? nameInput : msgInput).focus();
      return;
    }

    // Honeypot: bots fill hidden fields. Pretend success, send nothing.
    if (form.elements.website && form.elements.website.value) {
      showStatus("success", "Thank you! Ucapan Anda have been delivered.");
      msgInput.value = ""; updateCounter();
      return;
    }

    var wait = cooldownLeft();
    if (wait > 0) {
      showStatus("error", "Tunggu beberapa detik sebelum mengirim lagi.");
      return;
    }

    setSubmitting(true);
    try {
      var row = await API.insertWish(v.values.name, v.values.message);

      // Show it instantly at the top of the list
      state.items.unshift(row);
      state.total += 1;
      state.loaded = true;
      stateEl.innerHTML = "";
      var card = renderCard(row, 0, true);
      card.classList.add("is-visible");
      listEl.insertBefore(card, listEl.firstChild);
      setBadge();
      updateLoadMore();

      markSent();
      msgInput.value = "";
      updateCounter();
      submitBtn.classList.add("is-success");
      submitLabel.textContent = "Terkirim  ✓";
      showStatus("success", "Terima kasih, " + v.values.name + "! Ucapan Anda have been delivered.");
      window.setTimeout(function () {
        submitBtn.classList.remove("is-success");
        submitLabel.textContent = "Kirim Ucapan";
      }, 2600);
    } catch (err) {
      if (err && err.code === "VALIDATION") {
        setFieldError("name", nameInput, "err-name", err.fields.name);
        setFieldError("message", msgInput, "err-message", err.fields.message);
      } else {
        showStatus("error", API.friendlyError(err, "insert"));
        if (window.console) console.error("[wishes] insert failed:", err);
      }
      submitLabel.textContent = "Kirim Ucapan";
    } finally {
      setSubmitting(false);
      if (!submitBtn.classList.contains("is-success")) submitLabel.textContent = "Kirim Ucapan";
    }
  });
})();
