(function () {
  "use strict";

  const getByHash = (h) => {
    if (!h || !h.startsWith('#') || h.length < 2) return null;
    const id = h.slice(1);
    let el = document.getElementById(id);
    if (!el) {
      try { el = document.getElementById(decodeURIComponent(id)); }
      catch (e) { return null; }
    }
    return el;
  };

  const initMissionBoardFilters = () => {
    const filterTags = document.querySelectorAll('.filter-tag');
    const clearButton = document.getElementById('clear-filter-btn');
    const projectContainers = document.querySelectorAll('.project-container');
    const projectLinks = document.querySelectorAll('.project-filter-link');
    const stickyFilterPanel = document.querySelector('.filter-panel-glow');
    const toc = document.getElementById('TableOfContents');

    if (projectContainers.length === 0) return;
    let activeTag = null;

    function scrollToElementWithOffset(element) {
      if (!element) return;
      let stickyHeaderBottom = 96;
      if (stickyFilterPanel) {
        const stickyTop = parseFloat(getComputedStyle(stickyFilterPanel).top) || 96;
        stickyHeaderBottom = stickyTop + stickyFilterPanel.offsetHeight;
      }
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - stickyHeaderBottom - 20;

      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: Math.max(0, offsetPosition), behavior: reduce ? 'auto' : 'smooth' });
    }

    function handleAnchorClick(e, link) {
      const targetId = link.getAttribute('href');
      if (targetId && targetId.startsWith('#')) {
        e.preventDefault();
        if (activeTag) clearFilter();
        const targetElement = getByHash(targetId);
        if (targetElement) {
          scrollToElementWithOffset(targetElement);
          history.pushState(null, null, targetId);
        }
      }
    }

    projectLinks.forEach(link => {
      link.addEventListener('click', (e) => handleAnchorClick(e, link));
    });

    if (toc) {
      toc.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        if (link) handleAnchorClick(e, link);
      });
    }

    function applyFilter(selectedTag) {
      let firstVisibleProject = null;

      projectContainers.forEach(project => {
        const issues = project.querySelectorAll('.issue-item');
        let projectHasVisibleIssue = false;
        issues.forEach(issue => {
          const hasTag = Array.from(issue.querySelectorAll('[data-issue-tag]')).some(
            tagEl => tagEl.dataset.issueTag === selectedTag
          );
          issue.style.display = hasTag ? 'flex' : 'none';
          if (hasTag) {
            projectHasVisibleIssue = true;
          }
        });

        project.style.display = projectHasVisibleIssue ? 'block' : 'none';

        if (projectHasVisibleIssue && !firstVisibleProject) {
          firstVisibleProject = project;
        }
      });

      return firstVisibleProject;
    }

    function clearFilter() {
      activeTag = null;
      updateTagStyles(null);
      if (clearButton) clearButton.classList.add('hidden');
      projectContainers.forEach(project => {
        project.style.display = 'block';
        project.querySelectorAll('.issue-item').forEach(issue => {
          issue.style.display = 'flex';
        });
      });
    }

    function updateTagStyles(selectedTag) {
      filterTags.forEach(tag => {
        const active = tag.dataset.tag === selectedTag;
        tag.classList.toggle('is-active', active);
        tag.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    filterTags.forEach(tag => {
      tag.addEventListener('click', () => {
        const selectedTag = tag.dataset.tag;
        if (activeTag === selectedTag) {
          clearFilter();
          return;
        }
        activeTag = selectedTag;
        updateTagStyles(selectedTag);
        if (clearButton) clearButton.classList.remove('hidden');
        const firstVisibleElement = applyFilter(selectedTag);
        if (firstVisibleElement) {
          scrollToElementWithOffset(firstVisibleElement);
        }
      });
    });

    if (clearButton) {
      clearButton.addEventListener('click', clearFilter);
    }

    const initialHash = window.location.hash;
    if (initialHash) {
      setTimeout(() => {
        const targetElement = getByHash(initialHash);
        if (targetElement) {
          scrollToElementWithOffset(targetElement);
        }
      }, 100);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMissionBoardFilters);
  } else {
    initMissionBoardFilters();
  }
})();
