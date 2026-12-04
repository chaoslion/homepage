mod content

_default:
    just --choose

build:
    pnpm exec astro build
    pnpm exec rangefind build dist/client --enrich plugins/rangefind/enrich.mjs

preview:
    pnpm exec astro preview --host 0.0.0.0

clean:
    rm -rf dist* .astro

build-deploy: clean
    ASSETS_PREFIX=https://assets.alex.jaehnel.info just build
    cp package.json dist/package.json
    cd dist && pnpm install --prod && tar -czf ../dist.tar.gz .

init:
    cp -av /workspace/content/deploy/ /home/node/.ssh
    chmod 0600 /home/node/.ssh/key
    test -d node_modules || pnpm install
    pnpm exec astro telemetry disable
    uv sync

dev:
    pnpm exec astro dev --host 0.0.0.0

dev-kill:
    pnpm exec astro dev stop

check:
    pnpm exec astro check

assets-archive:
    uv run site-assets-archive

[confirm("overwrite assets?")]
assets-unarchive:
    #!/usr/bin/env bash
    set -euo pipefail
    archive=$(find . -type f -name "assets-*.tar.gz" -print0 | fzf --read0)
    tar -xvzf "$archive"
    rm "$archive"

[private]
deploy user host workspace:
    scp dist.tar.gz {{ user }}@{{ host }}:{{ workspace }}

provision user host workspace: (deploy user host workspace)
    ssh "{{ user }}"@"{{ host }}" 'bash -s' < content/deploy/provision.sh {{ workspace }}
