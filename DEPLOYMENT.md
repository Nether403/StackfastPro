# StackFast Deployment Guide

This guide covers deploying StackFast Full-Stack Builder to production.

## Prerequisites

- Node.js 18+ or Bun
- npm, yarn, or pnpm
- Vercel account (recommended) or any static hosting provider

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

### Required Variables

- `VITE_APP_ENV`: Set to `production` for production builds
- `VITE_CATALOG_VERSION`: Catalog version to load (default: `v1`)

### Optional Variables

- `VITE_ENABLE_ANALYTICS`: Enable anonymous analytics (default: `false`)
- `VITE_ENABLE_DEBUG`: Enable debug logging (default: `false`)
- `VITE_ENABLE_PERFORMANCE_LOGGING`: Enable performance monitoring (default: `false`)
- `VITE_WORKER_TIMEOUT`: Worker timeout in milliseconds (default: `1000`)
- `VITE_CATALOG_CACHE_HOURS`: Catalog cache duration in hours (default: `24`)

## Build for Production

### 1. Install Dependencies

```bash
npm install
```

### 2. Run Type Check

```bash
npm run type-check
```

### 3. Run Tests

```bash
npm test
```

### 4. Build

```bash
npm run build
```

This will:
- Compile TypeScript
- Bundle and minify JavaScript
- Optimize assets
- Generate sourcemaps
- Output to `dist/` directory

### 5. Preview Locally

```bash
npm run preview
```

Visit http://localhost:4173 to test the production build locally.

## Deploy to Vercel (Recommended)

### Option 1: Vercel CLI

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Deploy:
```bash
vercel
```

3. Follow the prompts to link your project

4. For production deployment:
```bash
vercel --prod
```

### Option 2: GitHub Integration

1. Push your code to GitHub
2. Visit [vercel.com](https://vercel.com)
3. Click "New Project"
4. Import your GitHub repository
5. Vercel will auto-detect Vite and configure build settings
6. Add environment variables in Vercel dashboard
7. Deploy!

### Vercel Configuration

The `vercel.json` file includes:
- Security headers (CSP, X-Frame-Options, etc.)
- Cache headers for assets and catalog
- SPA routing configuration

## Deploy to Other Platforms

### Netlify

1. Create `netlify.toml`:
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
    X-XSS-Protection = "1; mode=block"

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

2. Deploy via Netlify CLI or GitHub integration

### Cloudflare Pages

1. Connect your GitHub repository
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Add environment variables
5. Deploy!

### AWS S3 + CloudFront

1. Build the project:
```bash
npm run build
```

2. Upload `dist/` contents to S3 bucket

3. Configure S3 bucket for static website hosting

4. Create CloudFront distribution pointing to S3 bucket

5. Configure CloudFront to route all requests to `index.html` for SPA routing

## Performance Optimization

### Bundle Analysis

To analyze bundle size:

```bash
npm run build -- --mode analyze
```

### Optimization Features

The production build includes:
- Code splitting (React, UI components, utilities)
- Tree shaking
- Minification with Terser
- Asset optimization
- Web Worker bundling
- Long-term caching with content hashes

### Performance Targets

- Initial bundle: <500KB gzipped
- Rule evaluation: <50ms (laptop), <100ms (mobile)
- Time to Interactive: <3s on 3G

## Security

### Headers

Security headers are configured in `vercel.json`:
- Content Security Policy (CSP)
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- X-XSS-Protection
- Referrer-Policy
- Permissions-Policy

### Best Practices

1. **No Sensitive Data**: All data is public (tool metadata, rules)
2. **Client-Side Only**: No backend, no API keys
3. **CSP**: Strict Content Security Policy
4. **HTTPS Only**: Always use HTTPS in production
5. **Regular Updates**: Keep dependencies updated

## Monitoring

### Error Tracking

Consider integrating error tracking:
- Sentry
- LogRocket
- Rollbar

Add to `src/main.tsx`:
```typescript
if (import.meta.env.PROD) {
  // Initialize error tracking
}
```

### Analytics

If enabling analytics, use privacy-focused options:
- Plausible
- Fathom
- Simple Analytics

## Troubleshooting

### Build Fails

1. Clear node_modules and reinstall:
```bash
rm -rf node_modules package-lock.json
npm install
```

2. Check Node.js version (18+ required)

3. Run type check to identify TypeScript errors:
```bash
npm run type-check
```

### Worker Not Loading

1. Ensure `worker-src 'self' blob:` is in CSP
2. Check browser console for errors
3. Verify worker file is in build output

### Catalog Not Loading

1. Verify `public/catalog/v1/` directory exists
2. Check manifest.json is valid
3. Verify CORS headers if using CDN
4. Check browser console for network errors

### Performance Issues

1. Check bundle size with build analysis
2. Verify code splitting is working
3. Check for unnecessary re-renders with React DevTools
4. Profile with Chrome DevTools Performance tab

## Rollback

If you need to rollback a deployment:

### Vercel
```bash
vercel rollback
```

### Netlify
Use the Netlify dashboard to rollback to a previous deploy

## Continuous Deployment

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Vercel

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Run tests
        run: npm test
        
      - name: Build
        run: npm run build
        
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

## Post-Deployment Checklist

- [ ] Verify all pages load correctly
- [ ] Test tool selection and compatibility checking
- [ ] Test export functionality
- [ ] Verify catalog loads and caches properly
- [ ] Check browser console for errors
- [ ] Test on mobile devices
- [ ] Verify security headers with securityheaders.com
- [ ] Test performance with Lighthouse
- [ ] Verify analytics (if enabled)
- [ ] Test error boundaries with intentional errors

## Support

For deployment issues:
1. Check browser console for errors
2. Review build logs
3. Verify environment variables
4. Check hosting provider status page
5. Open an issue on GitHub

## Additional Resources

- [Vite Deployment Guide](https://vitejs.dev/guide/static-deploy.html)
- [Vercel Documentation](https://vercel.com/docs)
- [Web.dev Performance](https://web.dev/performance/)
- [MDN Security Headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers)
