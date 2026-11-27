#!/usr/bin/env python3
"""Update the Greenwave API and frontend Kustomize image tags together."""
import pathlib
import re
import sys

if len(sys.argv) != 3 or not re.fullmatch(r'sha-[0-9a-f]{40}(?:-run-[0-9]+-[0-9]+)?', sys.argv[2]):
    raise SystemExit('Usage: update_gitops.py GITOPS_DIR sha-<commit>[-run-<id>-<attempt>]')
path = pathlib.Path(sys.argv[1]) / 'workloads/greenwave/kustomization.yaml'
content = path.read_text()
for image in ('ghcr.io/joaonetocastro/greenwave-api', 'ghcr.io/joaonetocastro/greenwave-frontend'):
    pattern = rf'(?m)^(\s*- name: {re.escape(image)}\s*\n\s*newTag:)\s*\S+\s*$'
    content, count = re.subn(pattern, lambda match: f'{match.group(1)} {sys.argv[2]}', content)
    if count != 1:
        raise SystemExit(f'Expected exactly one image entry for {image} in the Kustomization')
path.write_text(content)
