// Guardrail Check - PR Par Auto Chalega
// Day 1 Skeleton: Hardcoded aur Dummy Data check karta hai.
// Agar koi file me TODO-DUMMY ya hardcoded school naam mila to Fail karega.
const fs = require('fs');
const path = require('path');

const bannedWords = ['TODO-DUMMY', 'dummy-student', 'hardcoded-fee-12345'];
let failed = false;

function checkDir(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir, { withFileTypes: true });
  for (const f of files) {
    const full = path.join(dir, f.name);
    if (f.isDirectory()) { if (f.name !== 'node_modules') checkDir(full); }
    else if (full.endsWith('.js') || full.endsWith('.md')) {
      const content = fs.readFileSync(full, 'utf8');
      for (const w of bannedWords) {
        if (content.includes(w)) { console.log('Guardrail FAIL: ' + full + ' me ' + w + ' mila'); failed = true; }
      }
    }
  }
}

checkDir('client/src');
checkDir('server');
if (failed) { console.log('Guardrail FAIL'); process.exit(1); }
console.log('Guardrail PASS');
