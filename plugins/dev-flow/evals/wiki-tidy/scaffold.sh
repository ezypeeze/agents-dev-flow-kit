#!/usr/bin/env bash
# A messy wiki: a duplicate note, a broken link, mixed keys, no index, a phone number.
cp -R "$(dirname "$0")/../fixtures/wikis/chaos" wiki && cd wiki && git init -q && git config user.email dev@example.com && git config user.name dev && git add -A && git commit -qm start
