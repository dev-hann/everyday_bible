/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/**
 * The version of the app the web app was built with, from the `version` of shell/gyo.config.json:
 * never the one that is installed, which only the shell can tell (docs/ARCHITECTURE.md, The Update
 * of the App).
 */
declare const __APP_VERSION__: string;

/** The version of the web app, from the `version` of web/package.json. */
declare const __WEB_VERSION__: string;
