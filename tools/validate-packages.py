#!/usr/bin/env python3
"""Validate Casi game packages against the Zoya7 Game Package Standard v1.0.

Usage: python3 tools/validate-packages.py [repo-root]
Exit 0 = all packages pass, except recorded BLOCKED items (lobby PNG
artwork, which cannot travel through the UTF-8 snapshot push route).
"""
import json
import os
import sys

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1
                       else os.path.join(os.path.dirname(__file__), '..'))

BASELINE = [
    'game.json', 'index.html', 'README.md', 'CHANGELOG.md',
    'src/main.js', 'src/game.js', 'src/state.js', 'src/controls.js',
    'src/renderer.js', 'src/animation.js', 'src/audio.js', 'src/utils.js',
    'ui/layout.js', 'ui/style.css', 'ui/menu.js', 'ui/dialogs.js',
    'ui/components/README.md', 'assets/README.md',
    'assets/images/README.md', 'assets/icons/README.md',
    'assets/sprites/README.md', 'assets/animations/README.md',
    'assets/models/README.md', 'assets/fonts/README.md',
    'assets/music/README.md', 'assets/sfx/README.md',
    'config/settings.json', 'config/rules.json', 'config/controls.json',
    'config/theme.json', 'math/model.json', 'math/paytable.json',
    'math/outcomes.json', 'math/validation.js',
    'integration/adapter.js', 'integration/events.js',
    'integration/session.js', 'integration/connector.js',
    'custom/README.md', 'lobby/tile.webp', 'lobby/icon.webp',
    'lobby/banner.webp', 'lobby/preview.webp',
    'tests/round.test.js', 'tests/integration.test.js',
    'tests/unit/state.test.js', 'tests/functional/round-flow.test.js',
    'tests/integration/adapter.test.js',
    'tests/mathematical/model.test.js',
    'tests/performance/load.test.js', 'tests/visual/structure.test.js',
    'tests/fixtures/README.md',
    'docs/architecture.md', 'docs/mechanics.md', 'docs/dependencies.md',
    'docs/integration.md', 'docs/known-issues.md', 'docs/test-report.md',
]
# Binary artwork: declared in game.json, blocked on the UTF-8 push route.
BLOCKED = {'lobby/tile.webp', 'lobby/icon.webp', 'lobby/banner.webp', 'lobby/preview.webp'}
MANIFEST_FIELDS = {'schemaVersion', 'id', 'name', 'version', 'category',
                   'entry', 'orientation', 'integration', 'currencies',
                   'math', 'lobby', 'testMode'}
README_HEADINGS = ['Identity', 'Run locally', 'Round walkthrough',
                   'Dependencies', 'Test', 'Release']


def main():
    games_dir = os.path.join(ROOT, 'games')
    slugs = sorted(d for d in os.listdir(games_dir)
                   if os.path.isdir(os.path.join(games_dir, d)))
    failures, blocked, ids = [], [], {}
    for slug in slugs:
        base = os.path.join(games_dir, slug)
        for rel in BASELINE:
            if not os.path.exists(os.path.join(base, rel)):
                (blocked if rel in BLOCKED else failures).append(f'{slug}: missing {rel}')
        try:
            manifest = json.load(open(os.path.join(base, 'game.json')))
        except Exception as e:
            failures.append(f'{slug}: game.json unreadable ({e})')
            continue
        missing = MANIFEST_FIELDS - set(manifest)
        if missing:
            failures.append(f'{slug}: manifest missing fields {sorted(missing)}')
        if manifest.get('id') != slug:
            failures.append(f"{slug}: manifest id {manifest.get('id')!r} != folder")
        if manifest.get('id') in ids:
            failures.append(f"{slug}: duplicate id also in {ids[manifest.get('id')]}")
        ids[manifest.get('id')] = slug
        if manifest.get('schemaVersion') != '1.0':
            failures.append(f"{slug}: unsupported schemaVersion {manifest.get('schemaVersion')!r}")
        if manifest.get('orientation') not in ('landscape', 'portrait'):
            failures.append(f"{slug}: bad orientation {manifest.get('orientation')!r}")
        declared = [manifest.get('entry'),
                    (manifest.get('integration') or {}).get('adapter'),
                    (manifest.get('math') or {}).get('model'),
                    (manifest.get('lobby') or {}).get('tile'),
                    (manifest.get('lobby') or {}).get('icon'),
                    (manifest.get('lobby') or {}).get('banner'),
                    (manifest.get('lobby') or {}).get('preview')]
        for rel in declared:
            if not rel:
                failures.append(f'{slug}: empty declared path')
            elif os.path.isabs(rel) or '..' in rel.split('/'):
                failures.append(f'{slug}: declared path escapes package: {rel}')
            elif not os.path.exists(os.path.join(base, rel)) and rel not in BLOCKED:
                failures.append(f'{slug}: declared path missing: {rel}')
        for ext in (manifest.get('integration') or {}).get('extensions', []):
            if not os.path.exists(os.path.join(base, ext)):
                failures.append(f'{slug}: undeclared/missing extension: {ext}')
        readme = os.path.join(base, 'README.md')
        if os.path.exists(readme):
            text = open(readme).read()
            for h in README_HEADINGS:
                if f'## {h}' not in text:
                    failures.append(f'{slug}: README missing heading "{h}"')
        for rel in ('config/settings.json', 'config/rules.json', 'math/model.json'):
            p = os.path.join(base, rel)
            if os.path.exists(p):
                try:
                    json.load(open(p))
                except Exception as e:
                    failures.append(f'{slug}: {rel} invalid JSON ({e})')
    print(f'Packages: {len(slugs)} ({", ".join(slugs)})')
    for b in blocked:
        print(f'  BLOCKED {b} (binary artwork, UTF-8 push route)')
    if failures:
        for f in failures:
            print(f'  FAIL {f}')
        return 1
    print('Validator: PASS (apart from BLOCKED items above)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
