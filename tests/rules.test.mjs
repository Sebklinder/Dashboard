// Selbsttest: node tests/rules.test.mjs – Punkte der Spinnenmatrix
import assert from 'node:assert';
import '../rules.js';

const p = RULES.points10;
assert.equal(p(0, 120), 0);
assert.equal(p(null, 450), 0);
assert.equal(p(1, 120), 1);    // einmal gemacht ist nie 0
assert.equal(p(60, 120), 5);
assert.equal(p(119, 120), 9);  // 10 erst bei erreichtem Ziel
assert.equal(p(120, 120), 10);
assert.equal(p(300, 120), 10);
console.log('ok');
