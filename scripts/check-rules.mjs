/**
 * Simple validation script for rules.json
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const rulesPath = join(__dirname, '../public/catalog/v1/rules.json');
const rulesData = JSON.parse(readFileSync(rulesPath, 'utf-8'));

console.log('Validating rules.json...\n');

let errorCount = 0;
let capabilityCompatTotal = 0;
const ruleTypes = {
  mutualExclusiveCategory: 0,
  hardConflict: 0,
  requiresTool: 0,
  synergy: 0,
  capabilityCompat: 0,
  categoryCoverage: 0
};

rulesData.forEach((rule, index) => {
  // Check required fields
  if (!rule.id || !rule.version || !rule.kind) {
    console.error(`❌ Rule ${index + 1}: Missing required fields (id, version, kind)`);
    errorCount++;
    return;
  }
  
  // Count rule types
  if (ruleTypes.hasOwnProperty(rule.kind)) {
    ruleTypes[rule.kind]++;
  } else {
    console.error(`❌ Rule ${rule.id}: Unknown rule kind '${rule.kind}'`);
    errorCount++;
  }
  
  // Check capabilityCompat weight constraint
  if (rule.kind === 'capabilityCompat') {
    if (!rule.weight || rule.weight > 8) {
      console.error(`❌ Rule ${rule.id}: capabilityCompat weight ${rule.weight} exceeds max of +8`);
      errorCount++;
    }
    capabilityCompatTotal += rule.weight || 0;
  }
  
  // Check for negative weights on synergy rules
  if (rule.kind === 'synergy' && rule.weight < 0) {
    console.error(`❌ Rule ${rule.id}: synergy weight should be positive, got ${rule.weight}`);
    errorCount++;
  }
  
  // Check for positive weights on conflict rules
  if (rule.kind === 'hardConflict' && rule.weight > 0) {
    console.error(`❌ Rule ${rule.id}: hardConflict weight should be negative, got ${rule.weight}`);
    errorCount++;
  }
});

console.log(`📊 Validation Summary:`);
console.log(`Total rules: ${rulesData.length}`);
console.log(`\nRule type breakdown:`);
Object.entries(ruleTypes).forEach(([type, count]) => {
  console.log(`  ${type}: ${count}`);
});
console.log(`\nTotal capabilityCompat weight: ${capabilityCompatTotal}`);
console.log(`Errors: ${errorCount}`);

// Check specific required rules
const requiredRules = [
  { id: 'synergy-nextjs-vercel', weight: 12 },
  { id: 'synergy-nextjs-tailwind', weight: 4 }
];

requiredRules.forEach(({ id, weight }) => {
  const rule = rulesData.find(r => r.id === id);
  if (!rule) {
    console.error(`\n❌ Missing required rule: ${id}`);
    errorCount++;
  } else if (rule.weight !== weight) {
    console.error(`\n❌ Rule ${id} should have weight ${weight}, got ${rule.weight}`);
    errorCount++;
  } else {
    console.log(`\n✅ Required rule ${id} found with correct weight ${weight}`);
  }
});

if (errorCount === 0) {
  console.log('\n✅ All rules are valid!');
  process.exit(0);
} else {
  console.error(`\n❌ Validation failed with ${errorCount} error(s)`);
  process.exit(1);
}
