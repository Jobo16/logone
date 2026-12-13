import {readFileSync} from 'node:fs';

/** Single source: package.json. Hardcoding it here drifted once already. */
export const APP_VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

/** kb-archive engineering name; user-facing brand is logone (see docs/BRAND.md). */
export const APP_NAME = 'kb-archive';
export const APP_DISPLAY_NAME = 'logone';
export const APP_TAGLINE_ZH = '一库 · 本机 AI 会话';
export const DEFAULT_PORT = Number(process.env.KB_ARCHIVE_PORT || 47821);
export const DATA_DIR_ROOT = '.kb-archive';
export const DB_FILE = 'library.sqlite';
export const ENV_DATA_DIR = 'KB_ARCHIVE_DATA_DIR';
/** @deprecated use KB_ARCHIVE_DATA_DIR */
export const LEGACY_ENV_DATA_DIR = 'MEMO_DATA_DIR';
export const LEGACY_ENV_PORT_VARS = ['MEMOCAT_PORT', 'PORT'];
/** Unpacked MV3 build output (npm run build:extension). */
export const EXTENSION_DIST_DIR = 'dist/logone-extension';
export const GITHUB_REPO_URL = 'https://github.com/Jobo16/logone';
export const PRODUCT_SITE_URL = 'https://logone.win';