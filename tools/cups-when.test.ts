// Times of the cups screens (src/cups/when.ts): words, quick picks, the phone's time fields and the calendar entry. Run: npm run test:cups
process.env.TZ = 'Asia/Kolkata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { closePicks, dayText, defaultClose, defaultMeet, fromField, googleCalendarUrl, icsPath, longText, meetPicks, startPicks, timeText, toField, whenText } from '../src/cups/when.ts';

const at = (text: string) => new Date(`${text}+05:30`).getTime();
const times = (list: number[]) => list.map(timeText);
const H = 3_600_000;

test('a time in words says the day only when it is needed', () => {
  const now = at('2026-12-22T19:10');
  assert.equal(timeText(at('2026-12-22T00:05')), '12:05 AM');
  assert.equal(timeText(at('2026-12-22T12:00')), '12:00 PM');
  assert.equal(whenText(at('2026-12-22T21:00'), now), '9:00 PM');
  assert.equal(whenText(at('2026-12-23T01:00'), now), '1:00 AM', 'still tonight');
  assert.equal(whenText(at('2026-12-23T01:00'), at('2026-12-22T09:00')), 'Tomorrow, 1:00 AM', 'said in the morning it needs the day');
  assert.equal(whenText(at('2026-12-23T21:00'), now), 'Tomorrow, 9:00 PM');
  assert.equal(whenText(at('2026-12-26T18:30'), now), 'Sat 26 Dec, 6:30 PM');
  assert.equal(dayText(at('2027-01-01T10:00'), now), 'Fri 1 Jan');
});

test('a long wait in words', () => {
  assert.equal(longText(10_000), '1 min');
  assert.equal(longText(45 * 60_000), '45 min');
  assert.equal(longText(2 * H), '2 h');
  assert.equal(longText(2 * H + 5 * 60_000), '2 h 5 min');
  assert.equal(longText(24 * H), '1 day');
  assert.equal(longText(51 * H), '2 days 3 h');
});

test("a start's quick picks are clean times in the future", () => {
  const evening = startPicks(at('2026-12-22T18:12'));
  assert.deepEqual(evening.map((p) => [p.label, timeText(p.at)]), [['In 30 min', '6:45 PM'], ['In 1 hour', '7:15 PM'], ['Tonight', '9:00 PM'], ['Tomorrow', '9:00 PM']]);
  const late = startPicks(at('2026-12-22T22:40'));
  assert.deepEqual(late.map((p) => p.label), ['In 30 min', 'In 1 hour', 'Tomorrow'], 'nothing left of tonight');
  for (let m = 0; m < 24 * 60; m += 7) {
    const now = at('2026-12-22T00:00') + m * 60_000;
    for (const p of [...startPicks(now), ...closePicks(now)]) assert.ok(p.at > now + 25 * 60_000 && p.at % (5 * 60_000) === 0, `${p.label} at ${timeText(now)}`);
  }
});

test('an open cup closes at 11 at night, or in two hours when that is near', () => {
  assert.equal(timeText(defaultClose(at('2026-12-22T18:12'))), '11:00 PM');
  assert.equal(whenText(defaultClose(at('2026-12-22T23:50')), at('2026-12-22T23:50')), '1:50 AM');
});

test('the meeting time is the evening hour inside the cup', () => {
  const now = at('2026-12-22T18:12');
  const close = at('2026-12-22T23:00');
  assert.deepEqual(times(meetPicks(now, close)), ['7:00 PM', '8:00 PM', '9:00 PM', '10:00 PM']);
  assert.equal(timeText(defaultMeet(now, close)!), '9:00 PM');
  assert.deepEqual(meetPicks(now, now + 20 * 60_000), [], 'no room for one');
  assert.equal(defaultMeet(now, now + 20 * 60_000), null);
  for (let m = 0; m < 24 * 60; m += 11) {
    const from = at('2026-12-22T00:00') + m * 60_000;
    for (const h of [1, 2, 4, 24]) for (const t of meetPicks(from, from + h * H)) assert.ok(t >= from + 20 * 60_000 && t <= from + h * H - 20 * 60_000, `${timeText(t)} from ${timeText(from)} for ${h} h`);
  }
});

test("the phone's time field keeps the moment", () => {
  const t = at('2026-12-22T21:05');
  assert.equal(toField(t), '2026-12-22T21:05');
  assert.equal(fromField(toField(t)), t);
  assert.equal(fromField(''), null);
  assert.equal(fromField('soon'), null);
});

test('the calendar entry carries the title, both times and the link', () => {
  const e = { title: 'Diwali Cup & friends', at: at('2026-12-22T21:00'), end: at('2026-12-22T22:00'), link: 'https://example.test/i/cup/DIWAL?by=Ravi' };
  const g = new URL(googleCalendarUrl(e));
  assert.equal(g.searchParams.get('text'), e.title);
  assert.equal(g.searchParams.get('dates'), '20261222T153000Z/20261222T163000Z');
  assert.equal(g.searchParams.get('details'), e.link);
  const ics = new URL(icsPath('DIWAL', e), 'https://example.test');
  assert.equal(ics.pathname, '/i/cup/DIWAL.ics');
  assert.equal(ics.searchParams.get('n'), e.title);
  assert.equal(Number(ics.searchParams.get('at')), e.at);
  assert.equal(Number(ics.searchParams.get('end')), e.end);
});
