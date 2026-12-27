#!/bin/sh
# fails when a key or a database password is in any tracked file or in the history
pat='AIza[0-9A-Za-z_-]{30,}|gsk_[0-9A-Za-z]{30,}|sk-or-v1-[0-9a-f]{30,}|gh[pousr]_[0-9A-Za-z]{30,}|postgres(ql)?://[^ :"]+:[^ @"]{6,}@[a-z0-9.-]+\.(tech|com|net|dev)|BEGIN (EC |RSA )?PRIVATE KEY'
if git log -p --all --no-color -- . ':!tools/secrets.sh' | grep -EIn "$pat"; then
  echo "A secret is in the repo or its history." >&2
  exit 1
fi
echo "No secrets found."
