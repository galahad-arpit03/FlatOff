// Builds the full website into ../_site: the marketing pages, with the app at /app/.
import { cpSync, rmSync } from 'node:fs';

rmSync('../_site', { recursive: true, force: true });
cpSync('../website', '../_site', { recursive: true });
cpSync('dist', '../_site/app', { recursive: true });
