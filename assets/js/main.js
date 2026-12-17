/* Hyphal Space: navigation, motion preferences, inquiry paths, and form delivery. */
(() => {
  "use strict";
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const body = document.body;
  const root = document.documentElement;

  const updateHeader = () => body.classList.toggle("scrolled", window.scrollY > 60);
  if ($("#header")) {
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }
  $("#preloader")?.remove();
  if ($("#copyright-year")) $("#copyright-year").textContent = new Date().getFullYear();

  const navToggle = $(".mobile-nav-toggle");
  const navLinks = $("#nav-links");
  const mobileOpen = () => body.classList.contains("mobile-nav-active");
  const setMobile = (open, restoreFocus = false) => {
    if (!navToggle || !navLinks) return;
    body.classList.toggle("mobile-nav-active", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    $("i", navToggle)?.classList.toggle("bi-list", !open);
    $("i", navToggle)?.classList.toggle("bi-x", open);
    if (open) $("a[href], button", navLinks)?.focus({ preventScroll: true });
    else if (restoreFocus) navToggle.focus({ preventScroll: true });
  };
  navToggle?.addEventListener("click", () => setMobile(!mobileOpen()));
  navLinks?.addEventListener("click", event => {
    if (event.target.closest("a[href]") && mobileOpen()) setMobile(false, true);
  });
  document.addEventListener("click", event => {
    if (mobileOpen() && !navLinks?.contains(event.target) && !navToggle?.contains(event.target)) setMobile(false, true);
  });
  document.addEventListener("keydown", event => {
    if (!mobileOpen()) return;
    if (event.key === "Escape") { event.preventDefault(); setMobile(false, true); }
    if (event.key !== "Tab") return;
    const controls = [...$$("a[href], button:not([disabled])", navLinks), navToggle].filter(el => el.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if ((event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last) || !controls.includes(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  });
  window.addEventListener("resize", () => { if (window.innerWidth >= 1200 && mobileOpen()) setMobile(false); }, { passive: true });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motionToggle = $("#motion-toggle");
  const revealElements = $$("[data-reveal]");
  let preferredPause = false;
  let revealObserver;
  try { preferredPause = localStorage.getItem("hyphalSpaceMotion") === "paused"; } catch { /* Storage is optional. */ }
  const motionPaused = () => reducedMotion.matches || preferredPause;
  const revealAll = () => {
    revealObserver?.disconnect();
    revealElements.forEach(element => element.classList.add("is-visible"));
  };
  const updateMotion = () => {
    const paused = motionPaused();
    root.classList.toggle("motion-paused", paused);
    if (motionToggle) {
      const label = paused ? "Resume motion" : "Pause motion";
      motionToggle.setAttribute("aria-pressed", String(paused));
      motionToggle.setAttribute("aria-label", label);
      motionToggle.disabled = reducedMotion.matches;
      motionToggle.title = reducedMotion.matches ? "Motion is paused by your device's reduced-motion setting." : label;
      if ($("[data-motion-label]", motionToggle)) $("[data-motion-label]", motionToggle).textContent = label;
      $("i", motionToggle)?.classList.toggle("bi-pause", !paused);
      $("i", motionToggle)?.classList.toggle("bi-play", paused);
    }
    if (paused) revealAll();
  };
  motionToggle?.addEventListener("click", () => {
    preferredPause = !motionPaused();
    try { localStorage.setItem("hyphalSpaceMotion", preferredPause ? "paused" : "running"); } catch { /* Motion still works without storage. */ }
    updateMotion();
  });
  reducedMotion.addEventListener("change", updateMotion);
  updateMotion();
  if ("IntersectionObserver" in window && !motionPaused()) {
    revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    }), { threshold: 0.08 });
    revealElements.forEach(element => { element.classList.add("reveal-ready"); revealObserver.observe(element); });
  }

  const modes = {
    collaboration: {
      title: "Bring us your challenge",
      copy: "Research, development, or funding. Share the opportunity and what you hope to achieve.",
      label: "Collaboration & funding",
      success: "Thanks. Your inquiry has been received. We look forward to learning more."
    },
    speaking: {
      title: "Bring the conversation to your audience",
      copy: "Talks, panels, workshops, and podcasts on fungal systems, circular design, and life beyond Earth.",
      label: "Speaking & conversations",
      success: "Thanks. Your speaking invitation has been received."
    },
    updates: {
      title: "Follow what comes next",
      copy: "Occasional research notes, project milestones, and opportunities. Choose the topics you care about.",
      label: "Research updates",
      success: "Thanks. Your update request has been received."
    }
  };
  const tabs = $$('[role="tab"][data-contact-tab]');
  const panels = $$("form[data-inquiry-form]");
  const selectMode = (mode, focus = false) => {
    const selected = tabs.find(tab => tab.dataset.contactTab === mode);
    if (!selected || !modes[mode]) return;
    tabs.forEach(tab => {
      const active = tab === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => { panel.hidden = panel.dataset.inquiryForm !== mode; });
    [["#contact-intro-title", "title"], ["#contact-intro-copy", "copy"], ["#contact-mode-label", "label"]].forEach(([selector, key]) => {
      if ($(selector)) $(selector).textContent = modes[mode][key];
    });
    if (focus) selected.focus({ preventScroll: true });
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectMode(tab.dataset.contactTab, true));
    tab.addEventListener("keydown", event => {
      const indices = { ArrowLeft: (index - 1 + tabs.length) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!(event.key in indices)) return;
      event.preventDefault();
      selectMode(tabs[indices[event.key]].dataset.contactTab, true);
    });
  });
  $$("[data-inquiry-target]").forEach(link => link.addEventListener("click", event => {
    const mode = link.dataset.inquiryTarget;
    if (!modes[mode] || !tabs.some(tab => tab.dataset.contactTab === mode)) return;
    event.preventDefault();
    setMobile(false);
    selectMode(mode, true);
    $("#contact")?.scrollIntoView({ behavior: motionPaused() ? "auto" : "smooth", block: "start" });
    if (window.location.hash !== "#contact") history.replaceState(null, "", "#contact");
  }));
  selectMode(tabs.find(tab => tab.getAttribute("aria-selected") === "true")?.dataset.contactTab || "collaboration");

  const showStatus = (form, state, message) => {
    const status = $("[data-form-status]", form);
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state;
    status.hidden = false;
    if (state !== "pending" && !form.hidden) { status.tabIndex = -1; status.focus({ preventScroll: true }); }
  };
  const trackResult = (mode, result) => {
    try {
      if (typeof window.gtag === "function") window.gtag("event", "inquiry_submission", { inquiry_path: mode, submission_result: result });
    } catch { /* Optional analytics must never affect inquiry delivery. */ }
  };
  if ("fetch" in window && "FormData" in window && "AbortController" in window) panels.forEach(form => {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (form.dataset.pending === "true" || !form.reportValidity()) return;
      const mode = form.dataset.inquiryForm;
      const values = new FormData(form);
      if (String(values.get("_honeypot") || "").trim()) {
        showStatus(form, "error", "This request could not be sent. Please refresh the page or email contact@hyphalspace.com.");
        return;
      }
      const payload = Object.create(null);
      const interests = [];
      for (const [name, value] of values.entries()) {
        if (typeof value !== "string") continue;
        if (name === "researchInterests" || /^researchInterests\[\d*\]$/.test(name)) { interests.push(value); continue; }
        if (name.startsWith("_")) continue;
        payload[name] = value;
      }
      payload._email = { subject: String(values.get("_email.subject") || "Hyphal Space inquiry") };
      payload._honeypot = "";
      if (mode === "updates" || interests.length) {
        payload.researchInterests = interests.length ? interests : ["generalUpdates"];
      }
      if ($('[name="researchUpdates"]', form)) payload.researchUpdates = values.has("researchUpdates");
      const button = $('button[type="submit"]', form);
      const buttonLabel = $("[data-submit-label]", button || form);
      const originalLabel = buttonLabel?.textContent;
      const controller = new AbortController();
      let timedOut = false;
      const timer = window.setTimeout(() => { timedOut = true; controller.abort(); }, 15000);
      form.dataset.pending = "true";
      form.setAttribute("aria-busy", "true");
      if (button) button.disabled = true;
      if (buttonLabel) buttonLabel.textContent = "Sending...";
      showStatus(form, "pending", "Sending your request...");
      try {
        const response = await fetch(form.action, {
          method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
          credentials: "omit", body: JSON.stringify(payload), signal: controller.signal
        });
        if (!response.ok) throw new Error("submission-failed");
        form.reset();
        showStatus(form, "success", modes[mode]?.success || "Thanks. Your request has been received.");
        trackResult(mode, "success");
      } catch {
        showStatus(form, "error", timedOut
          ? "We couldn't confirm delivery before the connection timed out. Your request may have reached us; your details are still here."
          : "We couldn't confirm delivery. Your details are still here. Please try again or use the email link.");
        trackResult(mode, timedOut ? "timeout" : "error");
      } finally {
        window.clearTimeout(timer);
        delete form.dataset.pending;
        form.removeAttribute("aria-busy");
        if (button) button.disabled = false;
        if (buttonLabel) buttonLabel.textContent = originalLabel;
      }
    });
  });

  const privacyDialog = $("#privacy-dialog");
  if (privacyDialog && typeof privacyDialog.showModal === "function") {
    $$("[data-open-privacy]").forEach(button => button.addEventListener("click", () => privacyDialog.showModal()));
    $$("[data-close-privacy]", privacyDialog).forEach(button => button.addEventListener("click", () => privacyDialog.close()));
    privacyDialog.addEventListener("click", event => {
      const rect = privacyDialog.getBoundingClientRect();
      if (event.target === privacyDialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) privacyDialog.close();
    });
  }
})();
