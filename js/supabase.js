
/* ==========================================================================
   Google Sheets layer — client, validation, insert + fetch for Doa dan Ucapan.
   Exposes: window.WishesAPI
   ========================================================================== */
(function () {
  "use strict";

  var cfg = window.WEDDING_CONFIG || {};
  var API_URL = cfg.wishesApiUrl || "";
  var LIMITS = { nameMin: 2, nameMax: 60, msgMin: 3, msgMax: 500 };

  function isConfigured() {
    return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(API_URL);
  }

  function validate(rawName, rawMessage) {
    var name = String(rawName || "").replace(/\s+/g, " ").trim();
    var message = String(rawMessage || "")
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    var errors = {};
    if (!name) errors.name = "Silakan isi nama Anda.";
    else if (name.length < LIMITS.nameMin) errors.name = "Nama Anda should have at least 2 characters.";
    else if (name.length > LIMITS.nameMax) errors.name = "Nama Anda can have up to 60 characters.";

    if (!message) errors.message = "Silakan tulis ucapan Anda.";
    else if (message.length < LIMITS.msgMin) errors.message = "Ucapan terlalu pendek.";
    else if (message.length > LIMITS.msgMax) errors.message = "Ucapan maksimal 500 karakter.";

    return { ok: Object.keys(errors).length === 0, values: { name: name, message: message }, errors: errors };
  }

  function friendlyError(err, action) {
    var verb = action === "insert" ? "mengirim ucapan" : "memuat ucapan";
    if (!err) return "Gagal " + verb + ". Silakan coba lagi.";
    if (err.code === "NOT_CONFIGURED") return "Buku ucapan belum terhubung.";
    if (typeof navigator !== "undefined" && navigator.onLine === false) return "Sepertinya Anda sedang offline. Periksa koneksi lalu coba lagi.";
    return "Gagal " + verb + ". Coba lagi sebentar.";
  }

  async function fetchWishes(opts) {
    opts = opts || {};
    var limit = opts.limit || 20;
    var offset = opts.offset || 0;

    if (!isConfigured()) {
      var e = new Error("Google Sheets belum diatur.");
      e.code = "NOT_CONFIGURED";
      throw e;
    }

    var response = await fetch(API_URL);
    if (!response.ok) throw new Error("Ucapan gagal dimuat.");

    var data = await response.json();
    var all = data.items || [];
    return { items: all.slice(offset, offset + limit), total: data.total || 0 };
  }

  async function insertWish(name, message) {
    var v = validate(name, message);
    if (!v.ok) {
      var e = new Error("Validation failed");
      e.code = "VALIDATION";
      e.fields = v.errors;
      throw e;
    }

    if (!isConfigured()) {
      var e2 = new Error("Google Sheets belum diatur.");
      e2.code = "NOT_CONFIGURED";
      throw e2;
    }

    var body = new URLSearchParams();
    body.append("name", v.values.name);
    body.append("message", v.values.message);

    await fetch(API_URL, {
      method: "POST",
      body: body
    });

    return {
      id: String(Date.now()),
      name: v.values.name,
      message: v.values.message,
      created_at: new Date().toISOString()
    };
  }

  window.WishesAPI = {
    LIMITS: LIMITS,
    isConfigured: isConfigured,
    validate: validate,
    fetchWishes: fetchWishes,
    insertWish: insertWish,
    friendlyError: friendlyError
  };
})();
