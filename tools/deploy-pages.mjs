// Publishes the built game (dist/) to a GitHub Pages repository of your own.
// Only dist/ is pushed: none of the studio's files (.claude/, references/, docs/) leave this
// machine. Design: docs/designs/rulebreaker-phone-overhaul.md (round 0, hosting).
//
//   GAME_PAGES_REPO=https://github.com/<you>/<repo>.git npm run deploy
//
// It builds, checks the tests pass, copies dist/ into a temporary folder, commits it as the
// only commit of the gh-pages branch, and force-pushes that branch. In the repository's
// Settings > Pages, choose "Deploy from a branch", branch gh-pages, folder / (root).
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const repo = process.env.GAME_PAGES_REPO;
if (!repo) {
  console.error('Set GAME_PAGES_REPO to your game repository, e.g. https://github.com/<you>/<repo>.git');
  process.exit(2);
}
if (/Claude-Code-Game-Studios/i.test(repo)) {
  console.error('Refusing to publish into the studio template repository. Use a repository of your own.');
  process.exit(2);
}

const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });

run('npm', ['test']);
run('npm', ['run', 'build']);

const dir = mkdtempSync(join(tmpdir(), 'rb-pages-'));
try {
  cpSync('dist', dir, { recursive: true });
  writeFileSync(join(dir, '.nojekyll'), '');
  run('git', ['init', '-q', '-b', 'gh-pages'], dir);
  run('git', ['add', '-A'], dir);
  run('git', ['commit', '-q', '-m', `deploy-${new Date().toISOString().replace(/[:.]/g, '-')}`], dir); // no spaces: Windows runs this through a shell
  run('git', ['push', '--force', repo, 'gh-pages'], dir);
  console.log('Published. GitHub Pages serves it at https://<you>.github.io/<repo>/ within a minute or two.');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
