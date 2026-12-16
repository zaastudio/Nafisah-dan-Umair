/* ==========================================================================
   Animation helpers — page transitions + scroll reveal.
   Exposes: window.Anim
   Everything respects prefers-reduced-motion.
   ========================================================================== */
(function () {
  "use strict";

  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function reduced() { return !!mq.matches; }

  var PAGE_MS = 1000;
  var observer = null;

  /** Cross-fade from one page to another. Resolves when finished. */
  function showPage(toEl, fromEl) {
    return new Promise(function (resolve) {
      if (!toEl || toEl.classList.contains("is-active")) return resolve();

      toEl.removeAttribute("inert");
      if (fromEl) fromEl.setAttribute("inert", "");

      // Next frame so the browser registers the starting state
      requestAnimationFrame(function () {
        toEl.classList.add("is-active");
        if (fromEl) fromEl.classList.remove("is-active");
        toEl.scrollTop = 0;
        window.setTimeout(resolve, reduced() ? 20 : PAGE_MS);
      });
    });
  }

  /** Fade elements in as they scroll into view. Stagger with style="--i:n". */
  function reveal(elements) {
    var list = Array.prototype.slice.call(elements || []);
    if (!list.length) return;

    if (reduced() || !("IntersectionObserver" in window)) {
      list.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    }
    list.forEach(function (el) { observer.observe(el); });
  }

  window.Anim = { reduced: reduced, showPage: showPage, reveal: reveal, PAGE_MS: PAGE_MS };
})();
