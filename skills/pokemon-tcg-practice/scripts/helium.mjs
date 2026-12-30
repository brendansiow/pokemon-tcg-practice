import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { platform, tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const site = 'https://tcgmasters.net/';

// macOS owns this window. Losing the tool session only drops the automation connection.
export async function openHelium(chromium) {
	if (platform() !== 'darwin') throw new Error('This launcher requires Helium on macOS.');
	const profile = await mkdtemp(join(tmpdir(), 'pokemon-tcg-practice-'));
	execFileSync('/usr/bin/open', [
		'-n', '-a', 'Helium', '--args', '--user-data-dir=' + profile,
		'--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
		'--no-first-run', '--no-default-browser-check', site
	]);
	return resumeHelium(chromium, profile, true);
}

// Reattach only to the dedicated profile. Never open, reload or guess a game tab here.
export async function resumeHelium(chromium, profile, starting = false) {
	const portFile = join(profile, 'DevToolsActivePort');
	let endpoint;
	for (let i = 0; i < (starting ? 50 : 1); i++) {
		try {
			const [port, path] = (await readFile(portFile, 'utf8')).trim().split('\n');
			if (/^\d+$/.test(port) && /^\/devtools\/browser\/[a-f0-9-]+$/i.test(path)) {
				endpoint = `ws://127.0.0.1:${port}${path}`;
				break;
			}
		} catch (error) {
			if (error.code !== 'ENOENT') throw error;
		}
		await delay(150);
	}
	if (!endpoint) throw new Error('Practice window is unavailable.');
	const browser = await chromium.connectOverCDP(endpoint, { timeout: 5000 });
	const tabs = () => browser.contexts().flatMap((context) => context.pages()).filter((p) => p.url().startsWith(site));
	for (let i = 0; starting && !tabs().length && i < 50; i++) await delay(150);
	const pages = tabs();
	if (pages.length !== 1) {
		await browser.close(); // Disconnect this client from the independently launched browser.
		throw new Error('Could not identify one practice tab. Keep the game open and check with the player.');
	}
	const page = pages[0];
	await page.bringToFront();
	return { browser, page, profile };
}
