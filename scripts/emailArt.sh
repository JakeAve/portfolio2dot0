#!/bin/sh
# Renders scripts/emailArt.html to static/email/*.gif with headless Chrome.
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
gif() { # name query
  "$CHROME" --headless --virtual-time-budget=60000 --timeout=90000 \
    --dump-dom "file://$PWD/scripts/emailArt.html$2" 2>/dev/null |
    sed -n 's/.*GIF:\([A-Za-z0-9+\/=]*\):END.*/\1/p' |
    base64 -d > "static/email/$1.tmp"
  [ -s "static/email/$1.tmp" ] || { rm "static/email/$1.tmp"; echo "failed: $1" >&2; exit 1; }
  mv "static/email/$1.tmp" "static/email/$1.gif"
}
gif confirmation "?title=Let's%20link%20up"
gif divider ""
