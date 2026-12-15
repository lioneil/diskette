import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, loadConfigFromFile } from 'vite';

// Prints the license text of every npm package in the production bundle, for the third-party notices file of a release.
// Run it from web/. The package list is every module the bundle holds, plus every key of package.json `dependencies`
// because a package that only re-exports (vue) leaves no module of its own. The packages are counted on stderr.

const licenseFile = /^(lic[a-z]{4}|copying|notice)/i;

/**
 * Builds the production bundle in memory and lists the module ids of every chunk.
 * @returns {Promise<string[]>} The module ids.
 */
async function bundledModuleIds() {
  const configPath = fileURLToPath(new URL('../vite.config.js', import.meta.url));
  const loaded = await loadConfigFromFile({ command: 'build', mode: 'production' }, configPath);
  const ids = new Set();
  const collector = {
    name: 'collect-module-ids',
    generateBundle(_options, bundle) {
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
}

/**
 * Finds the package directory a module id belongs to.
 * @param {string} id A module id, possibly with a query string.
 * @returns {string | null} The directory of the package, or null when the module is not in node_modules.
 */
function packageDirectory(id) {
  const path = id.split('?')[0];
  const marker = '/node_modules/';
  const at = path.lastIndexOf(marker);
  if (at === -1) return null;
  const parts = path.slice(at + marker.length).split('/');
  const name = parts[0].startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
  return path.slice(0, at + marker.length) + name;
}

/**
 * Reads the name, version and license texts of one package.
 * @param {string} directory The package directory.
 * @returns {string} The notice block of the package.
 */
function notice(directory) {
  const { name, version } = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
  const files = readdirSync(directory)
    .filter((file) => licenseFile.test(file) && statSync(join(directory, file)).isFile())
    .sort();
  if (files.length === 0) throw new Error(`${name} has no license file in ${directory}`);
  const texts = files.map((file) => readFileSync(join(directory, file), 'utf8').trim());
  return [`${name} ${version}`, '-'.repeat(60), ...texts].join('\n');
}

const directories = new Set();
for (const id of await bundledModuleIds()) {
  const directory = packageDirectory(id);
  if (directory) directories.add(directory);
}
const { dependencies = {} } = JSON.parse(readFileSync('package.json', 'utf8'));
for (const name of Object.keys(dependencies)) directories.add(join(process.cwd(), 'node_modules', name));

const sorted = [...directories].sort();
process.stdout.write(sorted.map(notice).join('\n\n') + '\n');
console.error(`${sorted.length} npm packages`);
