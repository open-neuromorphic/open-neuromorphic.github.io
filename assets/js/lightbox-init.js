(function () {
  "use strict";

  const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const getCaptionFragment = (trigger) => {
    const frag = document.createDocumentFragment();

    const figure = trigger.closest("figure");
    const figcaption = figure ? figure.querySelector("figcaption") : null;
    if (figcaption && figcaption.textContent.trim()) {
      Array.from(figcaption.childNodes).forEach((node) => {
        frag.appendChild(node.cloneNode(true));
      });
      return frag;
    }

    const glAttr = trigger.getAttribute("data-glightbox") || "";
    const descMatch = glAttr.match(/description\s*:\s*([^;]+)/i);
    if (descMatch) {
      const ref = descMatch[1].trim();
      const descEl = ref.startsWith(".") || ref.startsWith("#") ? document.querySelector(ref) : null;
      if (descEl && descEl.textContent.trim()) {
        Array.from(descEl.childNodes).forEach((node) => {
          frag.appendChild(node.cloneNode(true));
        });
        return frag;
      }
    }

    const inlineDesc = trigger.querySelector(".glightbox-desc");
    if (inlineDesc && inlineDesc.textContent.trim()) {
      Array.from(inlineDesc.childNodes).forEach((node) => {
        frag.appendChild(node.cloneNode(true));
      });
      return frag;
    }

    const fallbackText = trigger.getAttribute("data-description") || trigger.getAttribute("data-title") || "";
    if (fallbackText.trim()) {
      frag.appendChild(document.createTextNode(fallbackText.trim()));
      return frag;
    }

    return null;
  };

  const getTriggerSrc = (trigger) => {
    const href = trigger.getAttribute("href");
    if (href) return href;
    const img = trigger.tagName === "IMG" ? trigger : trigger.querySelector("img");
    return (img && (img.currentSrc || img.getAttribute("src"))) || "";
  };

  const getTriggerAlt = (trigger) => {
    const img = trigger.tagName === "IMG" ? trigger : trigger.querySelector("img");
    return (img && img.getAttribute("alt")) || trigger.getAttribute("data-title") || "";
  };

  const initLightbox = () => {
    if (!document.querySelector(".glightbox")) return;

    let overlay = null;
    let dialog = null;
    let stage = null;
    let imgEl = null;
    let captionEl = null;
    let counterEl = null;
    let closeBtn = null;
    let prevBtn = null;
    let nextBtn = null;

    let activeGallery = [];
    let activeIndex = 0;
    let previousFocus = null;

    const isOpen = () => Boolean(overlay && overlay.classList.contains("lb-open"));

    const closeModal = () => {
      if (!isOpen()) return;
      overlay.classList.remove("lb-open");
      overlay.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      activeGallery = [];
      if (previousFocus && typeof previousFocus.focus === "function") {
        previousFocus.focus();
      }
      previousFocus = null;
    };

    const renderSlide = (index) => {
      if (!activeGallery.length) return;
      activeIndex = (index + activeGallery.length) % activeGallery.length;
      const trigger = activeGallery[activeIndex];
      const src = getTriggerSrc(trigger);
      if (!src) return;

      imgEl.classList.add("lb-loading");
      imgEl.onload = () => imgEl.classList.remove("lb-loading");
      imgEl.onerror = () => imgEl.classList.remove("lb-loading");
      imgEl.src = src;
      imgEl.alt = getTriggerAlt(trigger);
      if (imgEl.complete) imgEl.classList.remove("lb-loading");

      captionEl.textContent = "";
      const capFrag = getCaptionFragment(trigger);
      if (capFrag) {
        captionEl.appendChild(capFrag);
        captionEl.querySelectorAll("a[href]").forEach((a) => {
          const href = a.getAttribute("href") || "";
          if (/^https?:\/\//i.test(href)) {
            a.setAttribute("target", "_blank");
            a.setAttribute("rel", "noopener");
          }
        });
        captionEl.classList.remove("lb-hidden");
      } else {
        captionEl.classList.add("lb-hidden");
      }

      const multi = activeGallery.length > 1;
      prevBtn.classList.toggle("lb-hidden", !multi);
      nextBtn.classList.toggle("lb-hidden", !multi);
      counterEl.classList.toggle("lb-hidden", !multi);
      counterEl.textContent = multi ? `${activeIndex + 1} / ${activeGallery.length}` : "";
    };

    const ensureModal = () => {
      if (overlay) return;

      overlay = document.createElement("div");
      overlay.id = "lb-overlay";
      overlay.className = "lb-overlay";
      overlay.setAttribute("aria-hidden", "true");

      dialog = document.createElement("div");
      dialog.className = "lb-dialog";
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("aria-label", "Image preview");

      closeBtn = document.createElement("button");
      closeBtn.id = "lb-close";
      closeBtn.type = "button";
      closeBtn.className = "lb-close";
      closeBtn.setAttribute("aria-label", "Close image preview");
      closeBtn.textContent = "\u00d7";
      closeBtn.addEventListener("click", closeModal);

      prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "lb-nav lb-prev lb-hidden";
      prevBtn.setAttribute("aria-label", "Previous image");
      prevBtn.textContent = "\u2039";
      prevBtn.addEventListener("click", () => renderSlide(activeIndex - 1));

      nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "lb-nav lb-next lb-hidden";
      nextBtn.setAttribute("aria-label", "Next image");
      nextBtn.textContent = "\u203a";
      nextBtn.addEventListener("click", () => renderSlide(activeIndex + 1));

      stage = document.createElement("div");
      stage.className = "lb-stage";

      imgEl = document.createElement("img");
      imgEl.className = "lb-img";

      captionEl = document.createElement("div");
      captionEl.className = "lb-caption lb-hidden";
      captionEl.setAttribute("aria-live", "polite");

      counterEl = document.createElement("div");
      counterEl.className = "lb-counter lb-hidden";
      counterEl.setAttribute("aria-live", "polite");

      stage.appendChild(imgEl);
      dialog.appendChild(closeBtn);
      dialog.appendChild(prevBtn);
      dialog.appendChild(nextBtn);
      dialog.appendChild(stage);
      dialog.appendChild(captionEl);
      dialog.appendChild(counterEl);
      overlay.appendChild(dialog);

      overlay.addEventListener("click", (e) => {
        if (e.target === overlay || e.target === dialog || e.target === stage) closeModal();
      });

      document.addEventListener("keydown", (e) => {
        if (!isOpen()) return;
        if (e.key === "Escape") {
          closeModal();
          return;
        }
        if (activeGallery.length > 1 && e.key === "ArrowLeft") {
          e.preventDefault();
          renderSlide(activeIndex - 1);
          return;
        }
        if (activeGallery.length > 1 && e.key === "ArrowRight") {
          e.preventDefault();
          renderSlide(activeIndex + 1);
          return;
        }
        if (e.key === "Tab") {
          const fs = Array.from(dialog.querySelectorAll(FOCUSABLE)).filter(
            (el) => el.offsetParent !== null
          );
          if (!fs.length) return;
          const first = fs[0];
          const last = fs[fs.length - 1];
          if (!dialog.contains(document.activeElement)) {
            e.preventDefault();
            (e.shiftKey ? last : first).focus();
          } else if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });

      document.body.appendChild(overlay);
    };

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest(".glightbox");
      if (!trigger || (overlay && overlay.contains(trigger))) return;
      if (!getTriggerSrc(trigger)) return;

      e.preventDefault();
      ensureModal();

      const searchModal = document.querySelector("[data-search-modal]");
      const searchClose = document.querySelector("[data-search-close]");
      if (searchModal && !searchModal.classList.contains("hidden") && searchClose) {
        searchClose.click();
      }
      const ogModal = document.getElementById("og-image-modal");
      const ogClose = document.getElementById("og-modal-close");
      if (ogModal && !ogModal.classList.contains("hidden") && ogClose) {
        ogClose.click();
      }

      const galleryName = trigger.getAttribute("data-gallery");
      if (galleryName) {
        activeGallery = Array.from(document.querySelectorAll(".glightbox")).filter(
          (el) => el.getAttribute("data-gallery") === galleryName && getTriggerSrc(el)
        );
      } else {
        activeGallery = [trigger];
      }
      const startIndex = Math.max(0, activeGallery.indexOf(trigger));

      if (!isOpen()) {
        previousFocus = document.activeElement;
      }
      renderSlide(startIndex);
      overlay.classList.add("lb-open");
      overlay.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLightbox);
  } else {
    initLightbox();
  }
})();
