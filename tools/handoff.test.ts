// What this app does when it is opened from the other one (src/handoff/rules.ts). Run: npm run test:handoff
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrival } from '../src/handoff/rules.ts';

type Got = NonNullable<Parameters<typeof arrival>[0]>;
const login = (id: string) => ({ token: 't', user: { id, displayName: id } }) as unknown as Got['login'];
const seat = { code: 'ABCD', token: 'a'.repeat(32), name: 'Priya' };
const got = (over: Partial<Got>): Got => ({ login: null, same: false, here: null, seat: null, ...over });
const guest = { loggedIn: false, userId: null, seatSent: false, seat: null };
const priya = { loggedIn: true, userId: 'priya', seatSent: false, seat: null };
const here = { name: 'Priya', username: 'priya_07', room: null };

test('nothing came along: a seat left in the other app is never passed over in silence', () => {
  assert.equal(arrival(null, priya), 'in');
  assert.equal(arrival(null, guest), 'failed');
  assert.equal(arrival(null, { ...priya, seatSent: true }), 'failed');
  assert.equal(arrival(null, { ...guest, seatSent: true }), 'failed');
});

test('a login new to this app is asked for first; the account known here goes straight in', () => {
  assert.equal(arrival(got({ login: login('priya') }), guest), 'ask');
  assert.equal(arrival(got({ login: login('rahul'), here }), priya), 'ask');
  assert.equal(arrival(got({ same: true, here, seat }), priya), 'enter');
  // its login here had only ended
  assert.equal(arrival(got({ login: login('priya'), seat }), { ...priya, loggedIn: false }), 'enter');
});

test("a guest's seat: asked for when someone is logged in here, or sits at another table", () => {
  assert.equal(arrival(got({ seat }), guest), 'enter');
  assert.equal(arrival(got({ here, seat }), priya), 'ask');
  // held back by the server, as the account here sits in a room of its own: said so when the link promised a seat
  assert.equal(arrival(got({ here: { ...here, room: 'WXYZ' } }), priya), 'enter');
  assert.equal(arrival(got({ here: { ...here, room: 'WXYZ' } }), { ...priya, seatSent: true }), 'failed');
  // back and forth with the same seat, and a guest at another table
  assert.equal(arrival(got({ seat }), { ...guest, seat: seat.token }), 'enter');
  assert.equal(arrival(got({ seat }), { ...guest, seat: 'b'.repeat(32) }), 'ask');
});
