// The slow tests: those not in test/modules, so that npm test takes less than a second.

var time = new Date(),
  passed = 0,
  total = 0;

console.log('\n Testing decimal.js (slow tests)\n');

[
  'acos',
  'asin',
  'asinh',
  'atan',
  'ln',
  'tan',
  'trig'
]
.forEach(function (module) {
  require('./slow/' + module);
  passed += T.result[0];
  total += T.result[1];
});

time = new Date() - time;
console.log('\n In total, ' + passed + ' of ' + total + ' tests passed in ' + (time / 1e3) + ' secs.\n');
