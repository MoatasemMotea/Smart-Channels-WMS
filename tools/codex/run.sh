#!/usr/bin/env bash
# Disposable Linux x64 sandbox. Never use a supplied database URL here.
set -euo pipefail
cd "$(dirname "$0")/../.."
mode=${1:-verify}
[[ $mode == verify || $mode == benchmark || $mode == dev ]] || exit 2
node -e 'if (process.versions.node.split(".")[0] !== "24") throw Error("Use Node 24")'
export NEXT_TELEMETRY_DISABLED=1
bin="$PWD/tools/codex/node_modules/@embedded-postgres/linux-x64/native/bin"
"$bin/postgres" --version
umask 077
root=$(mktemp -d /tmp/wms-check.XXXXXXXX)
data="$root/data"
export WMS_DATABASE_URL="postgresql://$(id -un)@localhost/postgres?host=$root"
cleanup() {
  if [[ -f "$data/postmaster.pid" ]]; then
    "$bin/pg_ctl" -D "$data" -m fast -w stop || return 1
  fi
  node -e 'require("node:fs").rmSync(process.argv[1], {recursive:true})' "$root"
}
trap cleanup EXIT
trap "exit 130" INT
trap "exit 143" TERM HUP
start_db() {
  "$bin/pg_ctl" -D "$data" -l "$root/server.log" -o "-k $root -h ''" -w start
}
"$bin/initdb" -D "$data" --auth-local=trust --auth-host=reject --locale=C -E UTF8 >/dev/null
start_db
node db/setup.ts init-training
node db/setup.ts upgrade-v2
node db/setup.ts upgrade-v3
if [[ $mode == benchmark ]]; then
  node tools/codex/benchmark.mjs
  exit
fi
if [[ $mode == dev ]]; then
  export WMS_ORIGIN=http://127.0.0.1:3100
  if [[ -n ${WMS_NEW_PASSWORD:-} ]]; then
    node db/setup.ts add-user storekeeper trainer trainer@example.org
    unset WMS_NEW_PASSWORD
  fi
  npm run dev -- -p 3100
  exit
fi
unset WMS_NEW_PASSWORD
npm test
node --test tests/pg.integration.ts
npm run typecheck
npm run build
node tools/codex/smoke.mjs
# Cold backup of synthetic data only. Restore into a different directory.
"$bin/pg_ctl" -D "$data" -m fast -w stop
tar -cf "$root/snapshot.tar" -C "$data" .
data="$root/restored"
mkdir "$data"
tar -xf "$root/snapshot.tar" -C "$data"
start_db
node tools/codex/smoke.mjs restored
