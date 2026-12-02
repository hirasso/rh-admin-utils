#!/usr/bin/env bash
# Write a changeset listing the shipped dependencies (prefixed + bundled) that changed since <base-ref>
# Usage: tools/renovate-changeset.sh <base-ref> <changeset-name>
set -e

base=$1
file=".changeset/$2.md"

# Prints "<name> <version>" for every shipped dependency in <ref>
get_shipped_versions() {
  git show "$1:composer.lock" | jq -r --argjson packages "$(jq '.extra.strauss.packages' composer.json)" \
    '.["packages-dev"][] | select(.name as $n | $packages | index($n)) | "\(.name) \(.version | ltrimstr("v"))"'

  git show "$1:pnpm-lock.yaml" | awk '
    /^importers:/ { i = 1 }
    i && /^  \.:$/ { r = 1; next }
    r && /^    dependencies:$/ { d = 1; next }
    d && !/^      / { exit }
    d && /^      [^ ]/ { n = $1; gsub(/\047|:$/, "", n) }
    d && /^        version:/ { v = $2; sub(/\(.*/, "", v); print n, v }'
}

changes=$(join -a 2 -o '0,1.2,2.2' -e '-' \
  <(get_shipped_versions "$base" | sort) \
  <(get_shipped_versions HEAD | sort) |
  awk '$2 != $3 { printf "- `%s`: %s → %s\n", $1, ($2 == "-" ? "new" : $2), $3 }')

if [ -z "$changes" ]; then
  rm -f "$file"
  exit 0
fi

printf -- '---\n"rh-admin-utils": patch\n---\n\nUpdate shipped dependencies\n\n%s\n' "$changes" > "$file"
echo "Wrote $file"
