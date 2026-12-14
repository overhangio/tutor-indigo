/**
 * Course About page "Related Courses": the learner's Suggested courses from the Learning Library
 * (GET /api/openlms/library/?tab=suggested, same list as /courses?tab=suggested), drawn with the
 * shared /courses card (lw-course-card-markup.js) and filled in by lw-course-cards.js.
 *
 * The section ([data-lw-related]) is server-rendered hidden and only shown once there is at least
 * one card. No courses, a 401 or any other failure leaves it hidden: there is nothing to retry
 * on a secondary section of the page.
 */
(function () {
  'use strict';

  var LIBRARY_URL = '/api/openlms/library/?tab=suggested&page=1&page_size=15';
  // Two rows of the About page's two-column grid.
  var MAX_CARDS = 4;
  // Don't hold the cards back forever on a slow card-info / completion lookup.
  var ENHANCE_TIMEOUT_MS = 2500;

  function getJson(url) {
    return fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (response) {
        if (!response.ok) { throw new Error('related_fetch_failed'); }
        return response.json();
      });
  }

  // Suggested rows minus the course this page is about (a learner who is not enrolled in it
  // can have it in their own Suggested list), de-duplicated, at most MAX_CARDS.
  function pickRows(data, currentCourseId) {
    if (!data || !Array.isArray(data.results)) { return []; }
    var seen = {};
    return data.results.filter(function (row) {
      if (!row || !row.courseId || row.courseId === currentCourseId || seen[row.courseId]) {
        return false;
      }
      seen[row.courseId] = true;
      return true;
    }).slice(0, MAX_CARDS);
  }

  function enhanceCards(root) {
    if (typeof window.lwCourseCardsEnhance !== 'function') { return Promise.resolve(); }
    var enhanced = Promise.resolve(window.lwCourseCardsEnhance(root)).catch(function () {});
    var timer;
    var timeout = new Promise(function (resolve) { timer = window.setTimeout(resolve, ENHANCE_TIMEOUT_MS); });
    return Promise.race([enhanced, timeout]).then(function () { window.clearTimeout(timer); });
  }

  // Incremented per load; only the newest one may render.
  var loadId = 0;

  function load(section) {
    var list = section.querySelector('[data-lw-related-list]');
    if (!list || typeof window.lwCourseCardHtml !== 'function') { return; }
    var currentCourseId = section.getAttribute('data-course-id') || '';
    var id = ++loadId;

    getJson(LIBRARY_URL).then(function (data) {
      if (id !== loadId) { return; }
      var rows = pickRows(data, currentCourseId);
      if (!rows.length) {
        section.hidden = true;
        return;
      }
      // Built and filled in off-screen, then swapped in at once (as on /courses).
      var staged = document.createElement('ul');
      staged.innerHTML = rows.map(function (row) {
        return '<li class="course-details-related-item" data-lw-tab="suggested">'
          + window.lwCourseCardHtml(row, { eager: false }) + '</li>';
      }).join('');
      return enhanceCards(staged).then(function () {
        if (id !== loadId) { return; }
        // A redraw after an unenroll replaces the card whose menu had focus: note it first.
        var focusedCard = list.contains(document.activeElement)
          ? document.activeElement.closest('.lw-course-card') : null;
        list.textContent = '';
        while (staged.firstChild) { list.appendChild(staged.firstChild); }
        section.hidden = false;
        if (focusedCard) { restoreFocus(section, list, focusedCard.getAttribute('data-course-id')); }
      });
    }).catch(function () {
      // Only a first load that fails hides the section; a failed redraw keeps the cards shown.
      if (id === loadId && !list.children.length) { section.hidden = true; }
    });
  }

  // Back to the same course's card (its title link) when it is still listed, else the heading.
  function restoreFocus(section, list, courseId) {
    var cards = list.querySelectorAll('.lw-course-card[data-course-id]');
    for (var i = 0; i < cards.length; i += 1) {
      if (cards[i].getAttribute('data-course-id') === courseId) {
        var link = cards[i].querySelector('[data-lw="title-link"]');
        if (link) { link.focus(); return; }
      }
    }
    var heading = section.querySelector('#course-details-related-heading');
    if (heading) { heading.focus(); }
  }

  function init() {
    var section = document.querySelector('section[data-lw-related]');
    if (!section) { return; }
    load(section);
    // Enrolling in, or unenrolling from, a course elsewhere on the page (a card's menu) changes
    // which courses are suggested: draw the list again.
    document.addEventListener('lw:enrollment-changed', function () { load(section); });
  }

  // Test hook (tests/js): the pure row selection, exposed only when a test asks for it.
  if (window.__LW_TEST__) {
    window.__LW_TEST__.relatedCourses = { pickRows: pickRows, MAX_CARDS: MAX_CARDS };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
