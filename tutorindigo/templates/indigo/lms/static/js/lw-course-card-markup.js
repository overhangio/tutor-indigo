/**
 * Markup for one .lw-course-card (styles: sass/courseware/_course-card.scss), shared by the
 * Learning Library on /courses (lw-courses-tabs.js) and "Related Courses" on the course About
 * page (lw-related-courses.js). lw-course-cards.js then fills in the learner-specific parts.
 *
 * window.lwCourseCardHtml(row, { eager }) -> HTML string for a row of GET /api/openlms/library/.
 * Every API field is escaped; it is safe in text and in quoted attributes.
 */
(function () {
  'use strict';

  var gettext = window.gettext || function (s) { return s; };
  var interpolate = window.interpolate || function (fmt, values) {
    return fmt.replace(/%\((\w+)\)s/g, function (match, key) { return values[key]; });
  };

  var HTML_ESCAPES = {
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  };

  function escapeHtml(value) {
    return (value == null ? '' : String(value)).replace(/[&<>"']/g, function (ch) {
      return HTML_ESCAPES[ch];
    });
  }

  // Assigned tab: completion-state tag per card (PRD LMS 5.3). Due and overdue dates are left to
  // the image badge, as on the learner dashboard card (CourseCardMeta).
  var STATUS_LABELS = {
    not_started: gettext('Not Started'),
    in_progress: gettext('In Progress'),
    failed: gettext('Failed'),
  };

  // Assigned rows carry status; other tabs don't, so nothing renders for them.
  function assignedChipsHtml(row) {
    if (!STATUS_LABELS[row.status]) { return ''; }
    return '<span class="lw-course-card__chip lw-course-card__chip--status lw-course-card__chip--' + escapeHtml(row.status) + '">'
      + escapeHtml(STATUS_LABELS[row.status]) + '</span>';
  }

  // options.eager: load the image eagerly (cards above the fold).
  function cardHtml(row, options) {
    var courseId = escapeHtml(row.courseId);
    var title = escapeHtml(row.title);
    var imageUrl = escapeHtml(row.imageUrl || '');
    var aboutUrl = escapeHtml(row.url || ('/courses/' + row.courseId + '/about'));
    var org = escapeHtml(row.org || '');
    var description = row.shortDescription ? '<p class="lw-course-card__description">' + escapeHtml(row.shortDescription) + '</p>' : '';
    var providerLabel = interpolate(gettext('By %(provider_name)s'), { provider_name: org }, true);

    return (
      '<article class="lw-course-card" aria-label="' + title + '"'
      + ' data-course-id="' + courseId + '"'
      + ' data-course-start="' + escapeHtml(row.courseStart || '') + '"'
      + ' data-about-url="' + aboutUrl + '">'
      + '<div class="lw-course-card__image">'
      + '<img src="' + imageUrl + '" alt="" decoding="async"'
      + ' loading="' + (options && options.eager ? 'eager' : 'lazy') + '"'
      + ' onload="this.setAttribute(\'data-loaded\', \'\')"'
      + ' onerror="this.onerror=null;this.src=\'/theming/asset/images/no_course_image.png\';" />'
      + '<div class="lw-course-card__badges">'
      + '<span class="lw-course-card__badge" data-lw="badge" hidden></span>'
      + '<span class="lw-course-card__badge lw-course-card__badge--completed" data-lw="score-badge" hidden></span>'
      + '</div>'
      + '</div>'
      + '<div class="lw-course-card__body">'
      + '<div class="lw-course-card__meta">'
      + '<div class="lw-course-card__heading">'
      + '<div class="lw-course-card__title-row">'
      + '<h3 class="lw-course-card__title"><a href="' + aboutUrl + '" data-lw="title-link">' + title + '</a></h3>'
      + '<span class="lw-course-card__rating" data-lw="rating" hidden>'
      + '<span class="lw-icon lw-icon--star" aria-hidden="true"></span>'
      + '<span aria-hidden="true" data-lw="rating-value"></span>'
      + '<span class="lw-sr-only" data-lw="rating-summary"></span>'
      + '</span>'
      + '</div>'
      + '<span class="lw-course-card__provider" data-lw="provider">' + providerLabel + '</span>'
      + '</div>'
      + description
      + '<div class="lw-course-card__chips">'
      + '<span class="lw-course-card__chip" data-lw="content-type" hidden></span>'
      + '<span class="lw-course-card__chip-plain" data-lw="duration-chip" hidden>'
      + '<span class="lw-icon lw-icon--clock" aria-hidden="true"></span>'
      + '<span data-lw="duration"></span>'
      + '</span>'
      + assignedChipsHtml(row)
      + '</div>'
      + '</div>'
      + '<div class="lw-course-card__bottom">'
      + '<div class="lw-course-card__progress" data-lw="progress" hidden>'
      + '<div class="lw-course-card__progress-label">'
      + '<span>' + gettext('In Progress') + '</span>'
      + '<span class="lw-course-card__progress-value" data-lw="progress-value"></span>'
      + '</div>'
      + '<div class="lw-course-card__progress-track" role="progressbar" aria-label="' + gettext('Course progress') + '"'
      + ' aria-valuemin="0" aria-valuemax="100" data-lw="progress-track">'
      + '<div class="lw-course-card__progress-bar" data-lw="progress-bar"></div>'
      + '</div></div>'
      + '<div class="lw-course-card__actions">'
      + '<a class="lw-course-card__cta" href="' + aboutUrl + '" data-lw="cta">'
      + '<span class="lw-icon lw-icon--play" aria-hidden="true" data-lw="cta-icon" hidden></span>'
      + '<span data-lw="cta-label">' + gettext('View Course') + '</span>'
      + '</a>'
      // Actions menu (learner dashboard CourseCardMenu); lw-course-cards.js shows it to
      // signed-in learners, with "Rate this course" and "Unenroll" for enrolled ones only.
      + '<div class="lw-course-card__menu" data-lw="menu" hidden>'
      + '<button type="button" class="lw-course-card__menu-toggle" aria-haspopup="true" aria-expanded="false"'
      + ' aria-label="' + escapeHtml(gettext('Course actions dropdown')) + '" data-lw="menu-toggle">'
      + '<span class="lw-icon lw-icon--more" aria-hidden="true"></span>'
      + '</button>'
      + '<ul class="lw-course-card__menu-list" role="menu" data-lw="menu-list" hidden>'
      + '<li role="none"><button type="button" class="lw-course-card__menu-item" role="menuitem"'
      + ' data-lw-action="my-list" data-lw="my-list-item">' + escapeHtml(gettext('Add to my list')) + '</button></li>'
      + '<li role="none" data-lw="rate-item"><button type="button" class="lw-course-card__menu-item" role="menuitem" data-lw-action="rate">'
      + escapeHtml(gettext('Rate this course')) + '</button></li>'
      + '<li role="none" data-lw="unenroll-item"><button type="button" class="lw-course-card__menu-item" role="menuitem" data-lw-action="unenroll">'
      + escapeHtml(gettext('Unenroll')) + '</button></li>'
      + '<li role="none" data-lw="share-facebook-item" hidden><button type="button" class="lw-course-card__menu-item" role="menuitem"'
      + ' data-lw-action="share" data-lw-site="facebook">' + escapeHtml(gettext('Share to Facebook')) + '</button></li>'
      + '<li role="none" data-lw="share-twitter-item" hidden><button type="button" class="lw-course-card__menu-item" role="menuitem"'
      + ' data-lw-action="share" data-lw-site="twitter">' + escapeHtml(gettext('Share to Twitter')) + '</button></li>'
      + '</ul></div>'
      + '</div></div></div></article>'
    );
  }

  window.lwCourseCardHtml = cardHtml;
}());
