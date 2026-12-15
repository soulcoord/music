const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const context = { console, performance, EventTarget, Event, structuredClone, parseLyricsText() {},
  localStorage: { getItem() { return null; }, setItem() {} },
  CustomEvent: class extends Event { constructor(type, options) { super(type); this.detail = options.detail; } } };
context.window = context; vm.createContext(context);
for (const path of ['core', 'typography', 'lyrics/render-hints', 'lyrics/model', 'lyrics/runtime', 'lyrics/alternate-text', 'player/state', 'visualizer/classic/timing', 'visualizer/classic/layout', 'visualizer/classic/segmentation']) vm.runInContext(fs.readFileSync('src/runtime/' + path + '.js', 'utf8'), context);
const F = context.Folia; let count = 0;
const test = (name, run) => { run(); count++; console.log('PASS', name); };
test('global parser entry supports JSON without losing the static class receiver', () => {
  const raw = context.parseLyricsText('[{"start":2,"end":6,"text":"hello"}]'); assert.equal(raw[0].time, 2); assert.equal(raw[0].type, 'standard');
});
test('runtime expires explicit ends and resolves gaps, next lines and backward seeks', () => {
  const timeline = new F.LyricsTimeline(); timeline.sync(F.LyricsData.parse([{ start: 2, end: 4, text: 'one' }, { start: 8, end: 10, text: 'two' }, { start: 12, end: 15, text: 'three' }]), 20);
  const runtime = new F.LyricsRuntime(timeline);
  assert.equal(runtime.get(0).activeLine, null); assert.equal(runtime.get(0).upcomingLine.text, 'one');
  assert.equal(runtime.get(3).nextLines.length, 2); assert.equal(runtime.get(4).activeLine, null);
  assert.equal(runtime.get(5).recentCompletedLine.text, 'one'); assert.equal(runtime.get(9).activeLine.text, 'two');
  assert.equal(runtime.get(3).activeLineIndex, 0); assert.equal(runtime.get(20).activeLineIndex, -1);
  assert.equal('context' in runtime.get(3), false);
});
test('word lifecycle has lookahead, inclusive active end and afterglow state', () => {
  const word = { start: 2, end: 3 };
  assert.equal(F.resolveWordState(word, 1.9), 'waiting'); assert.equal(F.resolveWordState(word, 1.95), 'active');
  assert.equal(F.resolveWordState(word, 3), 'active'); assert.equal(F.resolveWordState(word, 3.01), 'passed');
  assert.equal(F.resolveWordState(word, 4, { activeEnd: word => word.end + 2 }), 'active');
});
test('classic layouts are stable and intensity controls spread', () => {
  const line = { start: 14.25, words: [{}, {}, {}, {}, {}] };
  assert.deepEqual(F.createClassicLayout(line), F.createClassicLayout(line));
  assert(F.createClassicLayout(line, 'calm').every(pose => pose.x === 0 && pose.y === 0 && pose.rotation === 0));
  assert(F.createClassicLayout(line, 'chaotic').some((pose, index) => Math.abs(pose.x) > Math.abs(F.createClassicLayout(line)[index].x)));
});
test('semantic segmentation preserves all text and actual timing extents', () => {
  const text = '我真的還是很喜歡你', line = { text, start: 1, end: 9, words: Array.from(text).map((text, index) => ({ text, start: index + 1, end: index + 2 })) };
  const units = F.segmentLyric(line); assert.equal(units.map(unit => unit.text).join(''), text);
  assert(units.length < line.words.length); assert.equal(units[0].start, 1); assert.equal(units.at(-1).end, 10);
  const untimed = F.segmentLyric({ ...line, words: [] }); assert(untimed.every(unit => unit.start === 1 && unit.end === 9));
});
test('subtitle translation priority, two separate tracks, recent completion and upcoming fallback', () => {
  const activeLine = { text: 'main', translation: '翻譯', romanization: 'roman' }, nextLines = [{ text: 'next' }, { text: 'after' }, { text: 'third' }];
  let settings = structuredClone(F.playerUI.value), runtime = { activeLine, nextLines, recentCompletedLine: null };
  assert.equal(F.resolveSubtitle(runtime, settings)[0].text, '翻譯'); settings.subtitle.contentMode = 'both';
  assert.equal(F.resolveSubtitle(runtime, settings).map(track => track.kind).join(','), 'romanization,translation');
  runtime = { activeLine: null, nextLines: [], recentCompletedLine: activeLine }; assert.equal(F.resolveSubtitle(runtime, settings).length, 2);
  runtime = { activeLine: { text: 'main', translation: '//', romanization: '' }, nextLines }; assert.equal(F.resolveSubtitle(runtime, settings).length, 2);
  assert(F.resolveSubtitle(runtime, settings).every(track => track.kind === 'upcoming'));
  settings.showText = false; assert.equal(F.resolveSubtitle(runtime, settings).length, 0);
});
test('harmony survives parser and normalization with independent word stamps', () => {
  const lines = F.LyricsData.normalize(F.LyricsData.parse([{ start: 2, end: 8, text: 'main', backgroundVocals: [{ start: 3, end: 6, text: 'oh', translation: '和聲', words: [{ text: 'oh', start: 3, end: 5 }] }] }]), 20);
  assert.equal(lines[0].backgroundVocals[0].start, 3); assert.equal(lines[0].backgroundVocals[0].words[0].end, 5);
});
test('lyric offset uses one reversible playback transform', () => {
  F.playerUI.set({ lyricOffset: .65 }); assert.equal(F.playback.lyricTime(10), 10.65); assert.equal(F.playback.playbackTime(10.65), 10);
  assert.equal(F.playback.playbackTime(0), 0);
});
console.log(count + ' parity unit checks passed.');
