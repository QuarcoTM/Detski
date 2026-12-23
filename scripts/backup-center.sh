#!/usr/bin/env bash
# Run from a trusted host with PostgreSQL 17 tools and GnuPG.
set -euo pipefail
umask 077
: "${BACKUP_KEY_FILE:?Path to a private, random passphrase file}"
[[ -r "$BACKUP_KEY_FILE" && $(wc -c <"$BACKUP_KEY_FILE") -ge 32 ]] || exit 2
gpg_cmd=(gpg --batch --pinentry-mode loopback --no-symkey-cache --passphrase-file "$BACKUP_KEY_FILE")
case "${1:-backup}" in
  backup)
    : "${BACKUP_DIR:?Use a private off-site directory}" "${PGSERVICE:?Set a read-only PostgreSQL service}"
    mkdir -p "$BACKUP_DIR"
    tmp=$(mktemp "$BACKUP_DIR/.center-XXXXXXXX")
    trap 'rm -f -- "$tmp"' EXIT
    file="$BACKUP_DIR/center-$(date -u +%Y%m%dT%H%M%SZ)-${tmp##*-}.dump.gpg"
    pg_dump --no-password --format=custom --schema=center |
      "${gpg_cmd[@]}" --cipher-algo AES256 --symmetric --output - >"$tmp"
    "${gpg_cmd[@]}" --decrypt "$tmp" | pg_restore --list > /dev/null
    mv "$tmp" "$file"
    printf '%s\n' "$file"
    ;;
  verify)
    : "${2:?Encrypted archive path}"
    # A disposable offline cluster. Never connect pg_restore to the source.
    container=$(docker run --rm -d --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
    trap 'docker stop "$container" >/dev/null' EXIT
    for _ in {1..60}; do
      if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then break; fi
      sleep 1
    done
    "${gpg_cmd[@]}" --decrypt "$2" | docker exec -i "$container" pg_restore -U postgres -d postgres --no-owner --no-acl --exit-on-error --single-transaction
    result=$(docker exec "$container" psql -U postgres -Atc "select count(*) >= 10 and bool_and(rowsecurity) from pg_tables where schemaname='center'")
    [[ "$result" = t ]]
    docker exec "$container" psql -U postgres -v ON_ERROR_STOP=1 -c 'select count(*) as reservations from center.parties' -c 'select count(*) as logs from center.journal'
    ;;
  *) echo "Use backup or verify FILE" >&2; exit 2;;
esac
