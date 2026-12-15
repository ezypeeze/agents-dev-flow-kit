#!/usr/bin/env bash
# A Portuguese wiki with its own keys, index and log, as a git repo with an identity.
cp -R "$(dirname "$0")/../fixtures/wikis/pt" wiki && cd wiki && git init -q && git config user.email dev@example.com && git config user.name dev && git add -A && git commit -qm start
