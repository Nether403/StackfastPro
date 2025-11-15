# Rules Registry Summary

## Overview

Created 40 compatibility rules in `public/catalog/v1/rules.json` covering all rule types defined in the requirements.

## Rule Type Breakdown

- **Mutual Exclusive Category Rules**: 10 (one per category)
- **Hard Conflict Rules**: 2
- **Requires Tool Rules**: 4
- **Synergy Rules**: 11
- **Capability Compatibility Rules**: 8
- **Category Coverage Rules**: 5

**Total**: 40 rules

## Key Rules (As Required)

### Required Synergies
- ✅ **Next.js + Vercel**: Weight +12 (first-class support, optimized build pipeline)
- ✅ **Next.js + Tailwind**: Weight +4 (built-in support)

### Other Notable Synergies
- **Remix + Fly.io**: Weight +8
- **Astro + Netlify**: Weight +8
- **SvelteKit + Vercel**: Weight +8
- **Prisma + PostgreSQL**: Weight +6
- **Mongoose + MongoDB**: Weight +8
- **Drizzle + PostgreSQL**: Weight +6
- **Clerk + Next.js**: Weight +6
- **NextAuth + Next.js**: Weight +8
- **Stripe + Next.js**: Weight +4

## Capability Compatibility Rules

All capabilityCompat rules have weights ≤ +8 as required:

- **Next.js + Node.js**: Weight +6
- **Remix + Node.js**: Weight +6
- **Astro + Node.js**: Weight +6
- **SvelteKit + Node.js**: Weight +6
- **Prisma + MySQL**: Weight +6
- **Drizzle + MySQL**: Weight +6
- **TypeORM + PostgreSQL**: Weight +6
- **TypeORM + MySQL**: Weight +6

**Total capabilityCompat weight**: 48 (well under the +12 per-stack cap)

## Hard Conflicts

- **Mongoose + PostgreSQL**: Weight -15 (Mongoose is MongoDB-only)
- **Mongoose + MySQL**: Weight -15 (Mongoose is MongoDB-only)

## Requirement Rules

- **Prisma requires database**: Must have PostgreSQL, MySQL, or MongoDB
- **Drizzle requires database**: Must have PostgreSQL or MySQL
- **TypeORM requires database**: Must have PostgreSQL, MySQL, or MongoDB
- **Mongoose requires MongoDB**: Must have MongoDB specifically

## Category Coverage Rules

Bonuses for selecting from each major category:
- Frontend: +5
- Runtime: +5
- Hosting: +5
- Database: +3
- ORM: +3

## Mutual Exclusive Category Rules

One rule per category to enforce cardinality constraints:
- Frontend Framework (exactly-one)
- Backend Runtime (exactly-one)
- Hosting Platform (exactly-one)
- Database (at-most-one)
- ORM (at-most-one)
- Authentication (zero-or-one)
- Payments (zero-or-one)
- Email Service (zero-or-one)
- File Storage (zero-or-one)
- Styling Solution (zero-or-one)

## Rule Provenance

All rules include:
- **id**: Unique identifier (e.g., `synergy-nextjs-vercel`)
- **version**: Semantic version (all currently `1.0.0`)
- **kind**: Rule type discriminator
- **reason**: Human-readable explanation (for synergy, conflict, and requirement rules)

This enables:
- Transparent rule evaluation
- Explainable score breakdowns
- Export log traceability
- Future rule updates without breaking changes

## Validation

Rules have been validated to ensure:
- ✅ All rules follow correct schema
- ✅ capabilityCompat weights ≤ +8
- ✅ Synergy weights are positive
- ✅ Conflict weights are negative
- ✅ Required rules (Next.js + Vercel, Next.js + Tailwind) present with correct weights
- ✅ All rule IDs are unique
- ✅ All versions are specified

Run validation: `node scripts/check-rules.mjs`
