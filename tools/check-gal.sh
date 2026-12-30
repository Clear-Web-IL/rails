#!/bin/sh
set -eu

expected="gal 0.9.3"
if ! found=$(gal --version 2>/dev/null) || [ "$found" != "$expected" ]; then
  echo "The optional check needs $expected. See .agents/README.md." >&2
  exit 2
fi

exec gal check "$@"
