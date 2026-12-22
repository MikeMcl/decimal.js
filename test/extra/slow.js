// The slow tests: those moved from test/modules to keep npm test quick.

var time = new Date(),
  passed = 0,
  total = 0;

console.log('\n Testing decimal.js (slow tests)\n');

[
  'acos',
  'acosh',
  'asin',
  'asinh',
  'atan',
  'atan2',
  'atanh',
  'cos',
  'exp',
  'sin',
  'tan'
]
.forEach(function (module) {
  require('./slow/' + module);
  passed += T.result[0];
  total += T.result[1];
});

time = new Date() - time;
console.log('\n In total, ' + passed + ' of ' + total + ' tests passed in ' + (time / 1e3) + ' secs.\n');
