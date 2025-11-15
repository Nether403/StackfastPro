/**
 * Validation script for rules.json
 * Ensures all rules follow the correct schema and constraints
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import { RuleSchema } from '../src/types/rule';

const rulesPath = join(__dirname, '../public/catalog/v1/rules.json');
const rulesData = JSON.parse(readFileSync(rulesPath, 'utf-8'));

console.log('Validating rules.json...\n');

let errorCount = 0;
let capabilityCompatTotal = 0;

rulesData.forEach((rule: unknown, index: number) => {
  const result = RuleSchema.safeParse(rule);
  
  if (!result.success) {
    console.error(`❌ Rule ${index + 1} validation failed:`);
    console.error(result.error.format());
    errorCount++;
  } else {
    const validRule = result.data;
    
    // Check capabilityCompat weight constraint
    if (validRule.kind === 'capabilityCompat') {
      if (validRule.weight > 8) {
        console.error(`❌ Rule ${validRule.id}: capabilityCompat weight ${validRule.weight} exceeds max of +8`);
        errorCount++;
      }
      capabilityCompatTotal += validRule.weight;
    }
    
    // Check for negative weights on synergy rules
    if (validRule.kind === 'synergy' && validRule.weight < 0) {
      console.error(`❌ Rule ${validRule.id}: synergy weight should be positive, got ${validRule.weight}`);
      errorCount++;
    }
    
    // Check for positive weights on conflict rules
    if (validRule.kind === 'hardConflict' && validRule.weight > 0) {
      console.error(`❌ Rule ${validRule.id}: hardConflict weight should be negative, got ${validRule.weight}`);
      errorCount++;
    }
  }
});

console.log(`\n📊 Validation Summary:`);
console.log(`Total rules: ${rulesData.length}`);
console.log(`Errors: ${errorCount}`);
console.log(`Total capabilityCompat weight: ${capabilityCompatTotal}`);

// Check specific required rules
const requiredRules = [
  'synergy-nextjs-vercel',
  'synergy-nextjs-tailwind'
];

const ruleIds = rulesData.map((r: any) => r.id);
const missingRequired = requiredRules.filter(id => !ruleIds.includes(id));

if (missingRequired.length > 0) {
  console.error(`\n❌ Missing required rules: ${missingRequired.join(', ')}`);
  errorCount += missingRequired.length;
}

// Check for Next.js + Vercel synergy weight
const nextjsVercelRule = rulesData.find((r: any) => r.id === 'synergy-nextjs-vercel');
if (nextjsVercelRule && nextjsVercelRule.weight !== 12) {
  console.error(`\n❌ Next.js + Vercel synergy should have weight +12, got ${nextjsVercelRule.weight}`);
  errorCount++;
}

// Check for Next.js + Tailwind synergy weight
const nextjsTailwindRule = rulesData.find((r: any) => r.id === 'synergy-nextjs-tailwind');
if (nextjsTailwindRule && nextjsTailwindRule.weight !== 4) {
  console.error(`\n❌ Next.js + Tailwind synergy should have weight +4, got ${nextjsTailwindRule.weight}`);
  errorCount++;
}

if (errorCount === 0) {
  console.log('\n✅ All rules are valid!');
  process.exit(0);
} else {
  console.error(`\n❌ Validation failed with ${errorCount} error(s)`);
  process.exit(1);
}
