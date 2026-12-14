const test = require('node:test');
const assert = require('node:assert/strict');
const { isCollegeEmail } = require('../utils/email');

test('accepts the configured KPRIET domain case-insensitively', () => {
  assert.equal(isCollegeEmail('student@kpriet.ac.in'), true);
  assert.equal(isCollegeEmail('STUDENT@KPRIET.AC.IN'), true);
});

test('rejects other domains and lookalike suffixes', () => {
  assert.equal(isCollegeEmail('student@gmail.com'), false);
  assert.equal(isCollegeEmail('student@kpriet.ac.in.example.com'), false);
  assert.equal(isCollegeEmail('student@notkpriet.ac.in'), false);
});

test('rejects malformed and non-string email values', () => {
  assert.equal(isCollegeEmail('kpriet.ac.in'), false);
  assert.equal(isCollegeEmail('student@'), false);
  assert.equal(isCollegeEmail(null), false);
});
