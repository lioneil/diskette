import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, loadConfigFromFile } from 'vite';

// Prints the license text of every npm package in the production bundle, for the third-party notices file of a release.
// Run it from web/. The package list is every module the bundle holds, every key of package.json `dependencies` because
// a package that only re-exports (vue) leaves no module of its own, and every package whose code a bundled dist file
// includes, which the source map next to that file names. A package included that way and not installed has its license
// text in scripts/licenses/NAME. The packages are counted on stderr.

// Matches license, copying and notice files in either spelling and any case, since one package ships a lowercase license.
const LICENSE_FILE = /^(lic[a-z]{4}|copying|notice)/i;
const LICENSES_DIRECTORY = fileURLToPath(new URL('./licenses/', import.meta.url));

/**
 * Builds the production bundle in memory and lists the module ids of every chunk.
 *
 * @returns {Promise<string[]>} The module ids.
 */
const bundledModuleIds = async () => {
  const configPath = fileURLToPath(new URL('../vite.config.js', import.meta.url));
  const loaded = await loadConfigFromFile({ command: 'build', mode: 'production' }, configPath);
  const ids = new Set();
  const collector = {
    name: 'collect-module-ids',
    generateBundle: (_options, bundle) => {
      for (const chunk of Object.values(bundle)) {
        for (const id of chunk.moduleIds ?? []) ids.add(id);
      }
    },
  };
  const config = loaded.config;
  await build({
    ...config,
    configFile: false,
    logLevel: 'silent',
    plugins: [...config.plugins.filter((plugin) => plugin.name !== 'clean-dist'), collector],
    build: { ...config.build, write: false },
  });
  return [...ids];
};

/**
 * Finds the package directory a module id belongs to.
 *
 * @param {string} id - A module id, possibly with a query string.
 * @returns {string | null} The directory of the package, or null when the module is not in node_modules.
 */
const packageDirectory = (id) => {
  const path = id.split('?')[0];
  const marker = '/node_modules/';
  const at = path.lastIndexOf(marker);
  if (at === -1) return null;
  const parts = path.slice(at + marker.length).split('/');
  const name = parts[0].startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
  return path.slice(0, at + marker.length) + name;
};

/**
 * Lists the packages whose code a module includes, from the source map next to the module.
 *
 * @param {string} id - A module id, possibly with a query string.
 * @returns {Map<string, string | null>} The package names, each with the version its source path names, or null.
 */
const inlinedPackages = (id) => {
  const path = id.split('?')[0];
  const packages = new Map();
  if (!path.includes('/node_modules/') || !existsSync(`${path}.map`)) return packages;
  const { sources = [] } = JSON.parse(readFileSync(`${path}.map`, 'utf8'));
  for (const source of sources) {
    const directory = packageDirectory(source);
    if (!directory) continue;
    const name = directory.slice(directory.lastIndexOf('/node_modules/') + '/node_modules/'.length);
    const version = source.match(/\/\.pnpm\/(?:@[^/+]+\+)?[^/@]+@([^/_]+)/)?.[1] ?? null;
    if (!packages.has(name)) packages.set(name, version);
  }
  return packages;
};

/**
 * Reads the name, version and license texts of one package.
 *
 * @param {{ directory: string, name?: string, version?: string | null }} entry - The package directory, with the name
 *   and version to use when the directory holds no package.json.
 * @returns {string} The notice block of the package.
 * @throws {Error} When the package has no license file.
 */
const notice = ({ directory, name: fallbackName, version: fallbackVersion }) => {
  const manifest = join(directory, 'package.json');
  const { name, version } = existsSync(manifest)
    ? JSON.parse(readFileSync(manifest, 'utf8'))
    : { name: fallbackName, version: fallbackVersion };
  const files = existsSync(directory)
    ? readdirSync(directory)
        .filter((file) => LICENSE_FILE.test(file) && statSync(join(directory, file)).isFile())
        .sort()
    : [];
  if (files.length === 0) throw new Error(`${name} has no license file in ${directory}`);
  const texts = files.map((file) => readFileSync(join(directory, file), 'utf8').trim());
  return [`${name}${version ? ` ${version}` : ''}`, '-'.repeat(60), ...texts].join('\n');
};

const entries = new Map();
for (const id of await bundledModuleIds()) {
  const directory = packageDirectory(id);
  if (directory) entries.set(directory, { directory });
  for (const [name, version] of inlinedPackages(id)) {
    const installed = join(process.cwd(), 'node_modules', name);
    if (existsSync(join(installed, 'package.json'))) entries.set(installed, { directory: installed });
    else entries.set(join(LICENSES_DIRECTORY, name), { directory: join(LICENSES_DIRECTORY, name), name, version });
  }
}
const { dependencies = {} } = JSON.parse(readFileSync('package.json', 'utf8'));
for (const name of Object.keys(dependencies)) {
  const directory = join(process.cwd(), 'node_modules', name);
  entries.set(directory, { directory });
}

const sorted = [...entries.keys()].sort().map((key) => entries.get(key));
process.stdout.write(sorted.map(notice).join('\n\n') + '\n');
console.error(`${sorted.length} npm packages`);
