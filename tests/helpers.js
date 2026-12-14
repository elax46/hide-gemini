const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const EXT = path.join(__dirname, '..', 'extension');
const read = rel => fs.readFileSync(path.join(EXT, rel), 'utf8');
const json = rel => JSON.parse(read(rel));

// defaults.js and rules.js define plain globals; run them in a sandbox.
function loadShared() {
  const ctx = vm.createContext({});
  vm.runInContext(read('js/defaults.js') + '\n' + read('js/rules.js'), ctx);
  return ctx;
}

module.exports = { EXT, read, json, loadShared };
