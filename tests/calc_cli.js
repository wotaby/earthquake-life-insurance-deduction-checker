// stdin: JSON array of inputs -> stdout: JSON array of results
const { calculate } = require('../calc.js');
let s = ''; process.stdin.on('data', d => s += d).on('end', () => {
  console.log(JSON.stringify(JSON.parse(s).map(calculate)));
});
