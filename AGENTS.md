# Repository Guidelines

## Project Structure & Module Organization

This is a small CommonJS Node/Express application. `server.js` creates the app and mounts routers from `routes/`; reusable business logic lives in `lib/`. The browser interface and its assets are in `public/` (`index.html`, `js/app.js`, `css/style.css`). `config.js` holds shop, tax, coupon, inventory, and port settings. `data/db.json` is the local persistent store for products, orders, customers, settlements, and audit entries. `docs/` contains project documentation and diagrams. No test directory or test files are currently present.

## Build, Test, and Development Commands

- `npm install` installs dependencies declared in `package.json`.
- `npm start` runs `node server.js`; open `http://localhost:3000` locally.
- `npm test` is a placeholder that exits with an error; no test framework is configured.

There is no separate build or lint command configured. Do not treat the placeholder test script as a passing test suite.

## Coding Style & Naming Conventions

Match the existing JavaScript style: CommonJS `require`/`module.exports`, two-space indentation, semicolons, and single-quoted strings. Use descriptive camelCase for variables and functions (for example, `computeTotals`) and lowercase filenames for modules (for example, `pricing.js`). Keep HTTP handling in routers and put reusable calculations or persistence behavior in `lib/`. Preserve existing API response shapes unless a change requires a documented migration.

## Testing Guidelines

No automated tests or coverage requirements are defined. For changes to checkout, tax, coupon, Khata, inventory, or invoice behavior, manually verify representative cases and state the checks in the pull request. Avoid placing test or sample transactions in `data/db.json`; it is application data.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout, so no repository-specific commit convention could be confirmed. Use a short imperative commit subject, such as `Fix HSN rate on printed invoices`. Pull requests should explain the user-visible behavior, list affected routes or modules, describe validation performed, and include screenshots for browser UI changes. Call out any changes to stored data or configuration.

## Security & Configuration

Do not commit credentials or real customer data. Review `config.js` before deployment: it contains an admin key and shop details. Treat `data/db.json` as sensitive operational data and avoid replacing it during routine development.
