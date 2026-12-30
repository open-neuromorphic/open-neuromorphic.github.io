import { onReady } from "./ui-core.js";

const SKIP_TAGS = new Set([
  "A",
  "BUTTON",
  "CODE",
  "PRE",
  "KBD",
  "SAMP",
  "SCRIPT",
  "STYLE",
  "SVG",
  "FIGURE",
  "FIGCAPTION",
  "SUP",
  "SUB",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
]);

const SHOW_DELAY_MS = 180;
const HIDE_DELAY_MS = 140;
const VIEWPORT_PAD = 12;
const ANCHOR_GAP = 8;

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isCaseSensitivePhrase = (phrase) => {
  if (/^[A-Z0-9/-]{2,6}s?$/.test(phrase)) return true;
  if (/^(?:FeFETs?|AIMC|DVS|AER|BPTT|CMOS|HDC|VSA|IMC|LIF|PCM|RRAM|SNNs?|SRAM|STDP)$/.test(phrase)) {
    return true;
  }
  return false;
};

const isSkippedAncestor = (node, root) => {
  let el = node.parentElement;
  while (el && el !== root) {
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.getAttribute("role") === "doc-endnotes") return true;
    if (el.classList && (el.classList.contains("footnotes") || el.classList.contains("glossary-term"))) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
};

const getSectionKey = (node, root) => {
  let el = node.parentElement;
  while (el && el.parentElement && el.parentElement !== root) {
    el = el.parentElement;
  }
  let prev = el ? el.previousElementSibling : null;
  while (prev) {
    if (prev.tagName === "H2") return prev.id || prev.textContent.trim();
    prev = prev.previousElementSibling;
  }
  return "__intro__";
};

const buildEntries = (tips) => {
  const phraseMap = new Map();
  tips.forEach((tip) => {
    const slug = tip.getAttribute("data-glossary-tip") || "";
    const term = tip.getAttribute("data-glossary-term") || "";
    const aliasesRaw = tip.getAttribute("data-glossary-aliases") || "";
    if (!slug || !tip.id) return;

    const candidates = new Set();
    const baseTerm = term.replace(/\s*\([^)]*\)\s*/g, " ").trim();
    if (baseTerm.length >= 4) candidates.add(baseTerm);
    if (aliasesRaw) {
      aliasesRaw.split("|").forEach((a) => {
        const clean = a.trim();
        if (clean.length >= 2) candidates.add(clean);
      });
    }

    candidates.forEach((phrase) => {
      const key = isCaseSensitivePhrase(phrase) ? `CS:${phrase}` : `CI:${phrase.toLowerCase()}`;
      if (!phraseMap.has(key)) {
        phraseMap.set(key, {
          phrase,
          slug,
          tipId: tip.id,
          caseSensitive: isCaseSensitivePhrase(phrase),
        });
      }
    });
  });

  const sorted = Array.from(phraseMap.values()).sort((a, b) => b.phrase.length - a.phrase.length);
  const csList = sorted.filter((e) => e.caseSensitive);
  const ciList = sorted.filter((e) => !e.caseSensitive);

  const csLookup = new Map(csList.map((e) => [e.phrase, e]));
  const ciLookup = new Map(ciList.map((e) => [e.phrase.toLowerCase(), e]));

  const buildRegex = (list, flags) => {
    if (!list.length) return null;
    const alt = list.map((e) => escapeRegex(e.phrase)).join("|");
    return new RegExp(`(?<![A-Za-z0-9-])(${alt})(?![A-Za-z0-9-])`, flags);
  };

  return {
    csRegex: buildRegex(csList, "g"),
    ciRegex: buildRegex(ciList, "gi"),
    csLookup,
    ciLookup,
  };
};

const findNextMatch = (text, startIndex, matcher) => {
  let best = null;

  if (matcher.csRegex) {
    matcher.csRegex.lastIndex = startIndex;
    const m = matcher.csRegex.exec(text);
    if (m) {
      const entry = matcher.csLookup.get(m[1]);
      if (entry) best = { index: m.index, length: m[1].length, text: m[1], entry };
    }
  }

  if (matcher.ciRegex) {
    matcher.ciRegex.lastIndex = startIndex;
    const m = matcher.ciRegex.exec(text);
    if (m) {
      const entry = matcher.ciLookup.get(m[1].toLowerCase());
      if (
        entry &&
        (!best || m.index < best.index || (m.index === best.index && m[1].length > best.length))
      ) {
        best = { index: m.index, length: m[1].length, text: m[1], entry };
      }
    }
  }

  return best;
};

const annotateScope = (scope, matcher) => {
  const seenBySection = new Map();
  const textNodes = [];
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    if (current.nodeValue && current.nodeValue.trim().length >= 2 && !isSkippedAncestor(current, scope)) {
      textNodes.push(current);
    }
    current = walker.nextNode();
  }

  textNodes.forEach((textNode) => {
    const text = textNode.nodeValue;
    const secKey = scope.tagName === "ARTICLE" ? getSectionKey(textNode, scope) : "__scope__";
    let seen = seenBySection.get(secKey);
    if (!seen) {
      seen = new Set();
      seenBySection.set(secKey, seen);
    }

    let cursor = 0;
    let frag = null;

    while (cursor < text.length) {
      const match = findNextMatch(text, cursor, matcher);
      if (!match) break;

      if (seen.has(match.entry.slug)) {
        cursor = match.index + match.length;
        continue;
      }

      if (!frag) frag = document.createDocumentFragment();
      if (match.index > cursor) {
        frag.appendChild(document.createTextNode(text.slice(cursor, match.index)));
      }

      const link = document.createElement("a");
      link.className = "glossary-term";
      link.href = `#term-${match.entry.slug}`;
      link.setAttribute("interestfor", match.entry.tipId);
      link.setAttribute("aria-describedby", match.entry.tipId);
      link.textContent = match.text;
      frag.appendChild(link);

      seen.add(match.entry.slug);
      cursor = match.index + match.length;
    }

    if (frag) {
      if (cursor < text.length) {
        frag.appendChild(document.createTextNode(text.slice(cursor)));
      }
      textNode.parentNode.replaceChild(frag, textNode);
    }
  });
};

const wireHintAria = (root = document) => {
  root.querySelectorAll("a.glossary-term[interestfor]").forEach((trigger) => {
    const tipId = trigger.getAttribute("interestfor");
    const tip = tipId ? document.getElementById(tipId) : null;
    if (!tip || tip.getAttribute("popover") !== "hint") return;
    if (!tip.hasAttribute("role")) tip.setAttribute("role", "tooltip");
    if (!trigger.hasAttribute("aria-describedby") && !trigger.hasAttribute("aria-labelledby")) {
      trigger.setAttribute("aria-describedby", tipId);
    }
  });
};

const positionTooltip = (trigger, tip) => {
  tip.classList.add("glossary-tooltip-positioned");
  const rects = trigger.getClientRects();
  const trigRect = rects.length > 0 ? rects[0] : trigger.getBoundingClientRect();
  const tipRect = tip.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;

  let top = trigRect.top - tipRect.height - ANCHOR_GAP;
  if (top < VIEWPORT_PAD) {
    top = Math.min(vh - tipRect.height - VIEWPORT_PAD, trigRect.bottom + ANCHOR_GAP);
  }
  let left = trigRect.left + (trigRect.width - tipRect.width) / 2;
  left = Math.max(VIEWPORT_PAD, Math.min(vw - tipRect.width - VIEWPORT_PAD, left));

  tip.style.setProperty("--tip-x", `${Math.round(left)}px`);
  tip.style.setProperty("--tip-y", `${Math.round(top)}px`);
};

const initFallbackInteractions = (tips, { hasNativePopover, hasHintPopover }) => {
  let activeTrigger = null;
  let activeTip = null;
  let showTimer = null;
  let hideTimer = null;
  let pointerInsideTip = false;
  let pointerInsideTrigger = false;

  const clearTimers = () => {
    if (showTimer) {
      clearTimeout(showTimer);
      showTimer = null;
    }
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  };

  const isTipOpen = (tip) => {
    if (!tip) return false;
    if (hasNativePopover) return tip.matches(":popover-open");
    return tip.classList.contains(":popover-open");
  };

  const closeActive = () => {
    clearTimers();
    if (activeTrigger) activeTrigger.classList.remove("interest-source");
    if (activeTip) {
      activeTip.classList.remove("interest-target");
      if (hasNativePopover) {
        if (isTipOpen(activeTip)) {
          try { activeTip.hidePopover(); } catch {}
        }
      } else {
        activeTip.classList.remove(":popover-open");
      }
    }
    activeTrigger = null;
    activeTip = null;
    pointerInsideTip = false;
    pointerInsideTrigger = false;
  };

  const openFor = (trigger, tip) => {
    clearTimers();
    if (activeTip && activeTip !== tip) closeActive();
    if (activeTrigger && activeTrigger !== trigger) {
      activeTrigger.classList.remove("interest-source");
    }

    activeTrigger = trigger;
    activeTip = tip;
    trigger.classList.add("interest-source");
    tip.classList.add("interest-target");

    if (hasNativePopover) {
      if (!hasHintPopover) {
        tips.forEach((other) => {
          if (other !== tip && isTipOpen(other)) {
            try { other.hidePopover(); } catch {}
          }
        });
      }
      if (!isTipOpen(tip)) {
        try { tip.showPopover({ source: trigger }); }
        catch {
          try { tip.showPopover(); } catch {}
        }
      }
    } else {
      tip.classList.add(":popover-open");
    }

    positionTooltip(trigger, tip);
  };

  const scheduleShow = (trigger, tip) => {
    clearTimers();
    if (activeTrigger === trigger && isTipOpen(tip)) return;
    const delay = activeTip && isTipOpen(activeTip) ? 0 : SHOW_DELAY_MS;
    if (delay === 0) {
      openFor(trigger, tip);
    } else {
      showTimer = setTimeout(() => openFor(trigger, tip), delay);
    }
  };

  const scheduleHide = () => {
    if (showTimer) {
      clearTimeout(showTimer);
      showTimer = null;
    }
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!pointerInsideTrigger && !pointerInsideTip && document.activeElement !== activeTrigger) {
        closeActive();
      }
    }, HIDE_DELAY_MS);
  };

  document.querySelectorAll("a.glossary-term[interestfor]").forEach((trigger) => {
    const tip = document.getElementById(trigger.getAttribute("interestfor"));
    if (!tip) return;

    trigger.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      pointerInsideTrigger = true;
      scheduleShow(trigger, tip);
    });

    trigger.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      pointerInsideTrigger = false;
      scheduleHide();
    });

    trigger.addEventListener("focusin", () => {
      scheduleShow(trigger, tip);
    });

    trigger.addEventListener("focusout", () => {
      if (!pointerInsideTip) scheduleHide();
    });

    trigger.addEventListener("click", () => {
      closeActive();
    });
  });

  tips.forEach((tip) => {
    tip.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      pointerInsideTip = true;
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    });

    tip.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      pointerInsideTip = false;
      scheduleHide();
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeTip) closeActive();
  });

  if (!hasNativePopover) {
    document.addEventListener("click", (e) => {
      if (!activeTip) return;
      if (activeTip.contains(e.target) || (activeTrigger && activeTrigger.contains(e.target))) return;
      closeActive();
    });
  }

  const reposition = () => {
    if (activeTrigger && activeTip && isTipOpen(activeTip)) {
      positionTooltip(activeTrigger, activeTip);
    }
  };
  window.addEventListener("scroll", reposition, { passive: true });
  window.addEventListener("resize", reposition, { passive: true });
};

const initGlossaryTooltips = () => {
  const tips = Array.from(document.querySelectorAll("[data-glossary-tip]"));
  if (!tips.length) return;

  const scopes = Array.from(document.querySelectorAll("[data-glossary-scope]"));
  if (!scopes.length) return;

  const matcher = buildEntries(tips);
  scopes.forEach((scope) => annotateScope(scope, matcher));
  wireHintAria(document);

  const hasNativePopover = Object.hasOwn(HTMLElement.prototype, "popover");
  const hasNativeInterest = "interestForElement" in HTMLButtonElement.prototype;
  const hasHintPopover = (() => {
    if (!hasNativePopover) return false;
    const probe = document.createElement("div");
    probe.setAttribute("popover", "hint");
    return probe.popover === "hint";
  })();
  if (!hasNativeInterest) {
    initFallbackInteractions(tips, { hasNativePopover, hasHintPopover });
  } else if (!hasHintPopover && hasNativePopover) {
    document.addEventListener("beforetoggle", (e) => {
      const target = e.target;
      if (e.newState !== "open" || !target || !target.hasAttribute("data-glossary-tip")) return;
      tips.forEach((other) => {
        if (other !== target && other.matches(":popover-open")) {
          try { other.hidePopover(); } catch {}
        }
      });
    }, true);
  }
};

onReady(initGlossaryTooltips);
