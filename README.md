# StackFast Full-Stack Builder

A Full-Stack JavaScript Tech Stack Builder that helps developers select compatible tools for building modern web applications with intelligent recommendations and real-time validation.

## Features

- 🎯 **Smart Tool Selection**: Choose from curated categories of modern JavaScript tools
- ⚡ **Real-Time Validation**: Instant compatibility checking with explainable scoring
- 💡 **Intelligent Suggestions**: Context-aware recommendations based on your selections
- 📦 **Recipe-Based Export**: Generate working project configurations with proper setup guides
- 🎨 **Clean UI**: Built with React, TypeScript, and Tailwind CSS
- ♿ **Accessible**: WCAG 2.1 AA compliant with keyboard navigation

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS + shadcn/ui
- **State Management**: React Context API
- **Performance**: Web Workers for rules evaluation
- **Testing**: Vitest + React Testing Library
- **Validation**: Zod

## Getting Started

### Prerequisites

- Node.js 18+ or Bun
- npm, yarn, or pnpm

### Installation

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm test` - Run tests once
- `npm run test:watch` - Run tests in watch mode
- `npm run type-check` - Check TypeScript types
- `npm run lint` - Lint code

## Project Structure

```
stackfast-full-stack-builder/
├── src/
│   ├── components/        # React UI components
│   ├── engine/           # Rules engine, suggestion engine, export generator
│   ├── data/             # TypeScript modules (recipes, suggestions)
│   ├── templates/        # Export templates
│   ├── context/          # React Context providers
│   ├── hooks/            # Custom React hooks
│   ├── lib/              # Utility functions
│   └── types/            # TypeScript type definitions
├── tests/
│   ├── unit/             # Unit tests
│   ├── integration/      # Integration tests
│   ├── snapshots/        # Snapshot tests
│   └── performance/      # Performance benchmarks
├── public/
│   └── catalog/          # Static catalog data (JSON)
└── package.json
```

## Architecture

StackFast is a client-side only application with no backend dependencies:

- **Data-Driven**: All compatibility rules and tool metadata are defined in JSON
- **Web Workers**: Performance-critical rule evaluation runs in a Web Worker
- **Local Storage**: User selections persist in browser localStorage
- **Static Catalog**: Tool catalog is versioned and cached for offline use

## Development

### Adding New Tools

1. Update `public/catalog/v1/tools.json` with tool metadata
2. Add compatibility rules to `public/catalog/v1/rules.json`
3. Create export recipe in `src/data/recipes/`

### Running Tests

```bash
# Run all tests
npm test

# Run specific test file
npm test -- rules-engine.test.ts

# Run with coverage
npm test -- --coverage
```

## Contributing

This project follows strict TypeScript and accessibility standards. See `.kiro/steering/stackfast-standards.md` for detailed guidelines.

## License

MIT
