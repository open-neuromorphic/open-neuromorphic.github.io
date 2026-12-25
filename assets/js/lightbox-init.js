(function () {
  "use strict";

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
    if (!document.querySelector(".glightbox") || !window.ONM) return;

    let overlay = null;
    let dialogEl = null;
    let stage = null;
    let imgEl = null;
    let captionEl = null;
    let counterEl = null;
    let closeBtn = null;
    let prevBtn = null;
    let nextBtn = null;
    let modal = null;

    let activeGallery = [];
    let activeIndex = 0;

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

      dialogEl = document.createElement("div");
      dialogEl.className = "lb-dialog";
      dialogEl.setAttribute("role", "dialog");
      dialogEl.setAttribute("aria-modal", "true");
      dialogEl.setAttribute("aria-label", "Image preview");

      closeBtn = document.createElement("button");
      closeBtn.id = "lb-close";
      closeBtn.type = "button";
      closeBtn.className = "lb-close";
      closeBtn.setAttribute("aria-label", "Close image preview");
      closeBtn.textContent = "\u00d7";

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
      dialogEl.appendChild(closeBtn);
      dialogEl.appendChild(prevBtn);
      dialogEl.appendChild(nextBtn);
      dialogEl.appendChild(stage);
      dialogEl.appendChild(captionEl);
      dialogEl.appendChild(counterEl);
      overlay.appendChild(dialogEl);
      document.body.appendChild(overlay);

      modal = window.ONM.createDialog({
        id: "lightbox",
        root: overlay,
        focusContainer: dialogEl,
        initialFocus: closeBtn,
        openClasses: ["lb-open"],
        closedClasses: [],
        isBackdrop: (target) => target === overlay || target === dialogEl || target === stage,
        onClose: () => { activeGallery = []; },
        onKeyDown: (e) => {
          if (activeGallery.length > 1 && e.key === "ArrowLeft") {
            e.preventDefault();
            renderSlide(activeIndex - 1);
          } else if (activeGallery.length > 1 && e.key === "ArrowRight") {
            e.preventDefault();
            renderSlide(activeIndex + 1);
          }
        },
      });
      closeBtn.addEventListener("click", () => modal.close());
    };

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest(".glightbox");
      if (!trigger || (overlay && overlay.contains(trigger))) return;
      if (!getTriggerSrc(trigger)) return;

      e.preventDefault();
      ensureModal();

      const galleryName = trigger.getAttribute("data-gallery");
      if (galleryName) {
        activeGallery = Array.from(document.querySelectorAll(".glightbox")).filter(
          (el) => el.getAttribute("data-gallery") === galleryName && getTriggerSrc(el)
        );
      } else {
        activeGallery = [trigger];
      }
      renderSlide(Math.max(0, activeGallery.indexOf(trigger)));
      modal.open();
    });
  };

  if (window.ONM) window.ONM.onReady(initLightbox);
})();
