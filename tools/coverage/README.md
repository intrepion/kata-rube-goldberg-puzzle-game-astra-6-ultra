# Oddly authored coverage

With Node.js 24 or later, run from the repository root:

    npm ci --prefix tools/coverage --ignore-scripts --no-audit --no-fund
    npm run --prefix tools/coverage coverage

The engine and app-entry tests report first-party TypeScript line and branch coverage. All three app files are included; an unloaded file stays in the totals at zero. The entry test uses a deterministic DOM and frame fixture, not a browser or a screenshot. Normal build, formatter check, and site deployment are unchanged.
