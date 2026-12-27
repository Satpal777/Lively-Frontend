# Lively frontend

A React and Vite client with Aura Auth sign-in and a map view.

## Preview

[![Lively login page before authentication](screenshots/preview.jpg)](screenshots/preview.jpg)

## Local development

Run `bun install` and `bun run dev`. Use `bun run build` to produce the browser bundle.

The [Lively backend](https://github.com/Satpal777/Lively-Backend) supplies the live connection. Browser settings are read in `src/utils/config.js`. Treat all Vite client variables as public and keep secret values out of the browser bundle.

The screenshot shows the signed-out view. It does not require a working login session.
