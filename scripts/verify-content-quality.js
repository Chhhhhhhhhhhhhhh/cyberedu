#!/usr/bin/env node
// Check article structure, catalog and pack alignment, and navigable lesson links.
const {MODULES, SECTION_CONTENT: CN, SECTION_CONTENT_EN: EN, SECTION_CHECKPOINTS: zhQuiz, SECTION_CHECKPOINTS_EN: enQuiz} = require('../content.js');
const sectionsOf = mod => mod.chapters.flatMap(chapter => chapter.sections);
const sections = MODULES.flatMap(sectionsOf);
const keys = sections.map(section => section.contentKey);
const cnKeys = keys, enKeys = keys;
let pass = 0, fail = [];
const routes = new Set(MODULES.flatMap(mod => [mod.id, ...sectionsOf(mod).map(section => mod.id + '/' + section.id)]));
if (new Set(keys).size !== keys.length) fail.push('duplicate content key');
if (new Set(sections.map(section => section.id)).size !== sections.length) fail.push('duplicate section id');

for (const mod of MODULES) {
  const expected = new Map(sectionsOf(mod).map(section => [section.contentKey, section]));
  for (const lang of ['zh', 'en']) {
    const pack = require('../lessons/' + mod.id + '.' + lang + '.js');
    for (const [key, lesson] of Object.entries(pack)) {
      if (!expected.has(key)) fail.push(lang + ' has unlisted lesson ' + key);
      else if (Boolean(lesson.task) !== Boolean(expected.get(key).hasTask)) fail.push(lang + ' task metadata ' + key);
      for (const [, route] of lesson.html.matchAll(/href=["']#hub\/([a-z0-9-]+(?:\/[a-z0-9-]+)?)["']/g)) {
        if (!routes.has(route)) fail.push(lang + ' ' + key + ' links to missing lesson ' + route);
      }
    }
    for (const key of expected.keys()) {
      if (!Object.prototype.hasOwnProperty.call(pack, key)) fail.push(lang + ' missing lesson ' + key);
    }
  }
}
for (const k of cnKeys) {
  const v = CN[k];
  const ok = v && v.includes('本章你将学会') && (v.includes('动手练习') || v.includes('本章小结'));
  ok ? pass++ : fail.push('CN ' + k);
}
for (const k of enKeys) {
  const v = EN[k];
  if (!v || v.length < 500) { fail.push('EN ' + k + ' (empty/thin)'); continue; }
  const ok = v.includes('What You Will Learn') && (v.includes('Exercises') || v.includes('Chapter Summary'));
  ok ? pass++ : fail.push('EN ' + k);
}
for (const key of keys) {
  for (const quiz of [zhQuiz[key], enQuiz[key]]) {
    if (!Array.isArray(quiz) || quiz.length !== 2 || quiz.some(q => !q.question || !q.explanation ||
        !Array.isArray(q.options) || !Number.isInteger(q.answer) || !q.options[q.answer])) fail.push('Quiz ' + key);
  }
}
console.log(`content template gate: ${pass}/${cnKeys.length + enKeys.length} OK`);
if (fail.length) { console.log('MISSING FRAME:', fail.join(' | ')); process.exit(1); }
