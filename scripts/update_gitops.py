#!/usr/bin/env python3
"""Update the single Kustomize image tag shared by the API and migration job."""
import pathlib
import re
import sys

if len(sys.argv) != 3 or not re.fullmatch(r'sha-[0-9a-f]{40}(?:-run-[0-9]+-[0-9]+)?', sys.argv[2]):
    raise SystemExit('Usage: update_gitops.py GITOPS_DIR sha-<commit>[-run-<id>-<attempt>]')
path = pathlib.Path(sys.argv[1]) / 'workloads/greenwave/kustomization.yaml'
content = path.read_text()
updated, count = re.subn(r'(?m)^(\s*newTag:)\s*\S+\s*$', lambda m: f'{m.group(1)} {sys.argv[2]}', content)
if count != 1 or 'name: ghcr.io/joaonetocastro/greenwave-api' not in content:
    raise SystemExit('Expected exactly one Greenwave image tag in the Kustomization')
path.write_text(updated)
