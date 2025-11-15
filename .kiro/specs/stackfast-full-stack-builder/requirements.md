# Requirements Document

## Introduction

StackFast is a Full-Stack JavaScript Tech Stack Builder that helps developers select compatible tools for building modern web applications. The system provides intelligent recommendations based on a rule-based compatibility engine, validates tool combinations in real-time, and exports working configuration files using recipe-based templates. Unlike previous versions that tried to be everything, this version focuses specifically on composable building blocks for JavaScript full-stack development, excluding all-in-one platforms like Lovable or Replit.

The system enforces cardinality rules (exactly-one, at-most-one, zero-or-one) per category, uses a deterministic scoring algorithm with explainable breakdowns, and generates exports through versioned recipes that handle package.json, configuration files, and setup guides.

## Glossary

- **Stack Builder**: The main application interface where users select tools across different categories
- **Tool**: A specific technology, framework, or service (e.g., Next.js, Postgres, Vercel)
- **Category**: A functional grouping of tools with defined cardinality rules (e.g., Frontend Framework, Database, Hosting)
- **Cardinality**: The selection constraint for a category (exactly-one, at-most-one, zero-or-one, zero-to-many)
- **Compatibility Rule**: A typed, data-driven condition that determines conflicts, synergies, or requirements between tools
- **Smart Suggestion**: A contextual recommendation with priority level (high/medium/low) to add a tool based on current selections
- **Compatibility Score**: A deterministic metric (0-100) calculated from weighted rules with explainable breakdown
- **Stack Export**: Generated configuration files (package.json, setup guide, env files) based on recipe templates
- **Export Recipe**: A versioned template that defines how to generate files, dependencies, and setup steps for a tool combination
- **Rule Engine**: The data-driven system that evaluates compatibility rules and calculates scores
- **Score Breakdown**: An explainable list of bonuses and penalties that contribute to the compatibility score

## Requirements

### Requirement 1: Tool Selection Interface

**User Story:** As a developer, I want to select tools from curated categories, so that I can build a complete tech stack for my application.

#### Acceptance Criteria

1. WHEN the user opens the Stack Builder, THE Stack Builder SHALL display all available tool categories with clear labels
2. WHEN the user views a category, THE Stack Builder SHALL show between 3-5 curated tool options per category
3. WHEN the user selects a tool from a category, THE Stack Builder SHALL immediately update the stack display with the selected tool
4. WHERE a category is marked as optional, THE Stack Builder SHALL display the category in a collapsed state by default
5. WHEN the user expands an optional category, THE Stack Builder SHALL reveal the tool selection options for that category

### Requirement 2: Core Categories with Cardinality Rules

**User Story:** As a developer, I want to choose from essential full-stack categories with clear selection rules, so that I can build a valid application architecture.

#### Acceptance Criteria

1. THE Stack Builder SHALL provide a Frontend Framework category with cardinality exactly-one and options including Next.js, Remix, Astro, and SvelteKit
2. THE Stack Builder SHALL provide a Hosting category with cardinality exactly-one and options including Vercel, Railway, Fly.io, and Netlify
3. THE Stack Builder SHALL provide a Backend Runtime category with cardinality exactly-one and options including Node.js and Bun
4. THE Stack Builder SHALL provide a Database category with cardinality at-most-one and options including Postgres, MongoDB, and MySQL
5. THE Stack Builder SHALL provide an ORM category with cardinality at-most-one and options including Prisma, Drizzle, TypeORM, and Mongoose
6. THE Stack Builder SHALL enforce category cardinality at the selection layer (preventing invalid multi-selections) and surface an inline message before any conflicting selection is applied

### Requirement 3: Optional Feature Categories

**User Story:** As a developer, I want to optionally add authentication, payments, and other services, so that I can include only the features my application needs.

#### Acceptance Criteria

1. THE Stack Builder SHALL provide an Authentication category with cardinality zero-or-one and options including Clerk, Auth0, NextAuth, and Supabase Auth
2. THE Stack Builder SHALL provide a Payments category with cardinality zero-or-one and options including Stripe, Lemon Squeezy, and Paddle
3. THE Stack Builder SHALL provide an Email category with cardinality zero-or-one and options including Resend, SendGrid, and Postmark
4. THE Stack Builder SHALL provide a Storage category with cardinality zero-or-one and options including S3, Cloudinary, and UploadThing
5. THE Stack Builder SHALL provide a Styling category with cardinality zero-or-one and options including Tailwind CSS, CSS Modules, and vanilla-extract
6. WHEN the user has not expanded an optional category, THE Stack Builder SHALL NOT require a selection from that category

### Requirement 4: Real-Time Compatibility Validation

**User Story:** As a developer, I want to see compatibility issues immediately as I select tools with clear explanations, so that I can avoid incompatible combinations and understand why tools work well together.

#### Acceptance Criteria

1. WHEN the user selects two or more tools, THE Stack Builder SHALL evaluate rules and update the UI in accordance with the performance targets defined in Requirement 11
2. IF a compatibility conflict is detected, THEN THE Stack Builder SHALL display an error message identifying the conflicting tools with the specific reason from the rule definition
3. WHEN tools have a known integration or synergy, THE Stack Builder SHALL display a positive indicator showing the benefit with the specific reason from the rule definition
4. WHEN the user selects a tool that requires another tool, THE Stack Builder SHALL display an error if the required tool is not selected with a "Fix it" button that expands the required category
5. THE Stack Builder SHALL calculate and display an overall compatibility score from 0 to 100 using a deterministic algorithm starting at 50 (neutral), adding bonuses for synergies and category coverage, and subtracting penalties for conflicts
6. THE Stack Builder SHALL present an explainable breakdown of the compatibility score including a list of all bonuses and penalties with their reasons and weights

### Requirement 5: Smart Suggestions Engine

**User Story:** As a developer, I want to receive intelligent suggestions for additional tools with clear priorities and reasons, so that I can discover complementary technologies I might need.

#### Acceptance Criteria

1. WHEN the user selects a Frontend Framework, THE Stack Builder SHALL suggest adding a Database with high priority and reason "Most web applications need data storage"
2. WHEN the user selects a Database, THE Stack Builder SHALL suggest adding an ORM with high priority and reason "You need an ORM to work with [database name]"
3. WHEN the user adds both a Database and Authentication, THE Stack Builder SHALL suggest adding a Payments service with medium priority and reason "Most apps with user accounts monetize through payments"
4. WHEN the user selects Next.js, THE Stack Builder SHALL suggest Vercel with high priority and reason "First-class adapter and build pipeline"
5. WHEN the user clicks on a suggestion, THE Stack Builder SHALL expand the relevant category and pre-select the suggested tool
6. Smart Suggestions SHALL expose a priority badge (High/Med/Low) and a single-sentence reason
7. WHEN the user accepts a suggestion, THE Stack Builder SHALL pre-select the suggested tool and surface an Undo snackbar for 5 seconds

### Requirement 6: Data-Driven Compatibility Rules Engine

**User Story:** As a developer, I want the system to understand which tools conflict and which work well together through transparent, data-driven rules, so that I receive accurate and explainable validation.

#### Acceptance Criteria

1. THE rules engine SHALL include mutualExclusiveCategory invariants for categories with cardinality exactly-one, at-most-one, or zero-or-one. These MUST be validated in tests and MAY surface diagnostics for telemetry, but the UI prevents the conflict at selection time
2. Competing frontend frameworks (e.g., Next.js and Astro) SHALL be represented as a conflict rule in the registry with reason "Only one frontend framework may be selected"; the UI prevents the second selection and MAY surface this reason inline
3. WHEN one tool lists another tool in its integrations array, THE Stack Builder SHALL mark them as having a synergy with positive weight
4. WHEN two tools have explicit runtime or adapter or database compatibility (e.g., Tool.supports.runtime includes the other tool's runtime, or a published adapter exists), THE Stack Builder SHALL add a positive weight (capabilityCompat, defined as capability/adapter/DB compatibility) not exceeding +8 to avoid double-counting with synergy
5. WHEN a tool requires a specific category of tool and none is selected, THE Stack Builder SHALL display an error with severity error
6. Rules SHALL be loaded from a versioned JSON or TypeScript registry to enable updates without redeploying the application
7. Each rule SHALL include a reason string that is surfaced to the UI for transparency
8. THE Stack Builder SHALL support rule types including: mutualExclusiveCategory, hardConflict, requiresTool, synergy, capabilityCompat, and categoryCoverage
9. THE rules engine SHALL clamp the final score to [0, 100] and cap cumulative capabilityCompat bonuses to a maximum of +12 per stack
10. Each rule SHALL include a unique id and version, surfaced in developer diagnostics and included in the export log when a rule influences the export outcome

### Requirement 7: Recipe-Based Stack Export Functionality

**User Story:** As a developer, I want to export my selected stack as working configuration files using proven recipes, so that I can immediately start building my application with correct dependencies and setup.

#### Acceptance Criteria

1. THE exporter SHALL use recipes per tool combination to generate package.json with correct dependencies, devDependencies, scripts, and engines
2. WHEN the user exports the stack, THE Stack Builder SHALL generate a setup guide with installation commands in the correct order based on recipe postInstallSteps
3. WHEN the user exports the stack, THE Stack Builder SHALL include configuration files (e.g., prisma/schema.prisma, next.config.ts) based on recipe file templates
4. THE exporter SHALL include .env.example with all referenced environment variables from the recipe
5. THE Stack Builder SHALL provide the export in a downloadable compressed archive format (ZIP by default; TAR MAY be offered as a fallback) and copyable text format
6. WHEN the stack has compatibility warnings, THE Stack Builder SHALL include a "Caveats" section in the exported setup guide with reasons and workarounds
7. THE exporter SHALL include an Export Log with the list of applied recipes and files written
8. THE exporter SHALL fail with a clear message when a required recipe is missing for the selected stack
9. WHEN the user exports a stack, THE Stack Builder SHALL include links to vendor documentation for each selected tool
10. THE exporter SHALL generate a README.md setup guide that includes: (a) ordered postInstallSteps, (b) Caveats section (if any warnings), and (c) Links to vendor documentation for each selected tool
11. ON export failure due to missing recipes, THE exporter SHALL list the missing recipe key(s) and suggest the nearest supported combination (if available)
12. The Export Log SHALL include recipe id and version for each applied recipe and list the files each recipe generated
13. The exporter SHALL apply a dependency version policy, defaulting to caret ranges (e.g., ^14.2.0) unless a recipe pins a version; the policy SHALL be stated in the setup guide
14. The setup guide (README.md) SHALL include sections: Overview, Prerequisites, Install & Commands (ordered), Environment Variables, Caveats, Links to Documentation

### Requirement 8: Collapsible UI Sections

**User Story:** As a developer, I want to hide optional categories I don't need, so that the interface remains clean and focused.

#### Acceptance Criteria

1. WHEN the user views the Stack Builder, THE Stack Builder SHALL display required categories in an expanded state
2. WHEN the user views the Stack Builder, THE Stack Builder SHALL display optional categories in a collapsed state
3. WHEN the user clicks on a collapsed category header, THE Stack Builder SHALL expand that category with smooth animation
4. WHEN the user clicks on an expanded optional category header, THE Stack Builder SHALL collapse that category
5. WHEN a category is collapsed, THE Stack Builder SHALL display a count of selected tools in that category if any are selected

### Requirement 9: Tool Information Display with Data Provenance

**User Story:** As a developer, I want to see key information about each tool with transparency about data freshness, so that I can make informed decisions.

#### Acceptance Criteria

1. WHEN the user views a tool option, THE Stack Builder SHALL display the tool name and a brief description
2. WHEN the user hovers over a tool option, THE Stack Builder SHALL display additional details including supported languages and frameworks
3. WHEN a tool is selected, THE Stack Builder SHALL display its known integrations with other selected tools
4. THE Stack Builder SHALL indicate whether a tool is hosted, self-hostable, or both
5. THE Stack Builder SHALL display pricing information for each tool where applicable
6. THE Stack Builder SHALL display a "Last verified on [date]" timestamp for pricing information
7. THE Stack Builder SHALL link to vendor documentation where applicable
8. THE Stack Builder SHALL display a documentation link for each tool (docsUrl), distinct from pricing information
9. IF pricing last verified is older than 90 days, THE Stack Builder SHALL display a "May be outdated" badge

### Requirement 10: Responsive Design

**User Story:** As a developer, I want to use the Stack Builder on any device, so that I can plan my stack anywhere.

#### Acceptance Criteria

1. WHEN the user accesses the Stack Builder on a mobile device, THE Stack Builder SHALL display categories in a single column layout
2. WHEN the user accesses the Stack Builder on a tablet device, THE Stack Builder SHALL adapt the layout to the available screen width
3. WHEN the user accesses the Stack Builder on a desktop device, THE Stack Builder SHALL display categories in an optimal multi-column layout
4. THE Stack Builder SHALL maintain full functionality across all device sizes
5. THE Stack Builder SHALL use touch-friendly controls on mobile devices with minimum 44px touch targets

### Requirement 11: Performance and Accessibility

**User Story:** As a developer, I want the Stack Builder to be fast and accessible, so that I can use it efficiently regardless of my device or abilities.

#### Acceptance Criteria

1. THE Stack Builder SHALL complete rule evaluation and UI updates in less than 50 milliseconds for up to 40 selected tools on typical laptop hardware
2. THE Stack Builder SHALL complete rule evaluation and UI updates in less than 100 milliseconds on mid-range mobile devices
3. THE Stack Builder SHALL meet WCAG 2.1 AA standards including proper contrast ratios and visible focus states
4. THE Stack Builder SHALL provide keyboard navigation for all interactive elements
5. THE Stack Builder SHALL announce validation messages via ARIA live regions for screen reader users
6. THE Stack Builder SHALL run rule evaluation in a Web Worker when available; otherwise it SHALL fall back to main-thread evaluation with the same API
7. THE Stack Builder SHALL use a deterministic scoring algorithm starting at base 50, with maximum total bonus of +40 and maximum total penalty of -70, clamped to [0, 100]
8. Performance SHALL be measured as interaction-to-paint using performance.now() around rule evaluation; results SHALL be loggable in dev mode for QA

### Requirement 12: Privacy and Data Handling

**User Story:** As a developer, I want control over my data and privacy, so that my tool selections remain private unless I choose to share them.

#### Acceptance Criteria

1. THE Stack Builder SHALL NOT transmit tool selections or exports to third parties without explicit user opt-in
2. WHERE telemetry is enabled, THE Stack Builder SHALL log only anonymous event types including category viewed, tool added, tool removed, and export executed
3. THE Stack Builder SHALL provide a "Local-only mode" setting that disables all network requests except for loading the application
4. THE Stack Builder SHALL store all user selections in browser localStorage with no server-side persistence by default
5. THE Stack Builder SHALL provide a "Clear all data" button that removes all stored selections and preferences
6. THE Stack Builder SHALL provide Import/Export Selections as a local JSON file without contacting external services
7. Local persistence SHALL be client-only and SHALL NOT be accessed during SSR; the application SHALL hydrate without reading local storage on the server

### Requirement 13: Data Freshness and Catalog Management

**User Story:** As a developer, I want to know when tool information might be outdated, so that I can make decisions based on current data.

#### Acceptance Criteria

1. Pricing and integration metadata SHALL include a lastVerified timestamp
2. Data older than 90 days SHALL display a "May be outdated" badge
3. THE Stack Builder SHALL provide a "Refresh catalog" action that reloads the versioned registry without full app redeploy
4. WHEN catalog data is refreshed, THE Stack Builder SHALL display the refresh timestamp and number of tools updated
5. THE Stack Builder SHALL cache the catalog in localStorage with a 24-hour expiration for offline use

### Requirement 14: Testability and Quality Assurance

**User Story:** As a developer maintaining the Stack Builder, I want comprehensive tests, so that I can confidently make changes without breaking functionality.

#### Acceptance Criteria

1. The rules engine SHALL have unit tests covering: (a) cardinality invariants, (b) requiresTool rules, (c) synergy calculations, (d) score clamping and caps
2. The exporter SHALL have snapshot tests validating generated package.json, .env.example, and applied recipe log
3. The suggestions engine SHALL have tests for the four baseline suggestion rules: frontend→Database, Database→ORM, Auth+Database→Payments, Next.js→Vercel
4. THE Stack Builder SHALL have integration tests for the complete user flow: select tools, view diagnostics, accept suggestion, export stack
5. THE Stack Builder SHALL achieve minimum 80% code coverage for core engine logic (rules, scoring, export)
6. THE Stack Builder SHALL include Gherkin scenarios for: cardinality prevention, requires rule with "Fix it" CTA, score explainability, export failure messages, and data staleness badges
