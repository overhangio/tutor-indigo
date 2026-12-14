/**
 * Tests for the course About page "Related Courses" (lw-related-courses.js) and the shared card
 * markup it draws (lw-course-card-markup.js).
 *
 * Run from the theme repo root, no dependencies:
 *   node tests/js/lw-related-courses.test.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS_DIR = path.join(__dirname, '..', '..', 'tutorindigo', 'templates', 'indigo', 'lms', 'static', 'js');

function load(file) {
  const window = { __LW_TEST__: {}, gettext: (s) => s };
  const document = { readyState: 'loading', addEventListener() {} };
  const context = vm.createContext({ window, document });
  vm.runInContext(fs.readFileSync(path.join(JS_DIR, file), 'utf8'), context);
  return window;
}

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${error.message}`);
  }
}

const { pickRows, MAX_CARDS } = load('lw-related-courses.js').__LW_TEST__.relatedCourses;
const cardHtml = load('lw-course-card-markup.js').lwCourseCardHtml;

const row = (id) => ({ courseId: id, title: id });

test('Drops the course the About page is for', () => {
  const rows = pickRows({ results: [row('a'), row('here'), row('b')] }, 'here');
  assert.deepStrictEqual(rows.map((r) => r.courseId), ['a', 'b']);
});

test(`Keeps API order, de-duplicates and caps at ${MAX_CARDS}`, () => {
  const ids = ['a', 'b', 'a', 'c', 'd', 'e', 'f'];
  const rows = pickRows({ results: ids.map(row) }, 'x');
  assert.deepStrictEqual(rows.map((r) => r.courseId), ['a', 'b', 'c', 'd'].slice(0, MAX_CARDS));
});

test('A malformed response or empty rows give no cards', () => {
  // Arrays from the vm context are not deepStrictEqual to this realm's; compare lengths.
  assert.strictEqual(pickRows(null, 'x').length, 0);
  assert.strictEqual(pickRows({ results: 'nope' }, 'x').length, 0);
  assert.strictEqual(pickRows({ results: [null, {}, { title: 'no id' }] }, 'x').length, 0);
});

test('Card markup escapes API fields in text and attributes', () => {
  const html = cardHtml({
    courseId: 'course-v1:X+"><img src=x onerror=alert(1)>+1',
    title: '<script>alert(1)</script>',
    org: '<b>Org</b>',
    shortDescription: '"quoted" & <tags>',
    imageUrl: 'x" onerror="alert(1)',
  }, { eager: true });
  assert.ok(!/<script>|<img src=x|<b>/.test(html), 'raw markup leaked');
  assert.ok(!html.includes('x" onerror'), 'attribute broke out');
  assert.ok(html.includes('&lt;script&gt;'), 'title not escaped as text');
  assert.ok(html.includes('loading="eager"'));
});

test('Card markup loads images lazily unless eager', () => {
  assert.ok(cardHtml(row('a'), { eager: false }).includes('loading="lazy"'));
  assert.ok(cardHtml(row('a')).includes('loading="lazy"'));
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
