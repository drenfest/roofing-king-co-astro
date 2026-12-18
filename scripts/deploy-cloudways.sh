#!/usr/bin/env bash
# Executed on the Cloudways application over SSH. No credentials belong here.
set -euo pipefail
umask 022
app_root=$(realpath -- "$1")
release_id=$2
[[ "$release_id" =~ ^[a-f0-9]{40}$ ]] || { echo "Invalid release commit" >&2; exit 1; }
[[ -d "$app_root/public_html" && ! -L "$app_root/public_html" ]] || { echo "Unexpected web root" >&2; exit 1; }
[[ "$(cat "$app_root/private_html/astro-deploy/app-id")" == "6519803" ]] || { echo "Wrong Cloudways application" >&2; exit 1; }
work="$app_root/private_html/astro-deploy"
exec 9>"$work/deploy.lock"
flock -w 300 9
archive="$work/incoming/$release_id.tar.gz"
release="$work/releases/$release_id"
[[ -f "$archive" && ! -e "$release" ]] || { echo "Missing archive or existing release" >&2; exit 1; }
mkdir -p "$work/releases" "$work/backups"
chmod 700 "$work" "$work/backups"
# Reject archive paths that could escape the release directory.
while IFS= read -r entry; do
  [[ "$entry" != /* && "$entry" != ../* && "$entry" != */../* ]] || { echo "Unsafe archive member" >&2; exit 1; }
done < <(tar -tzf "$archive")
mkdir "$release"
tar -xzf "$archive" -C "$release" --no-same-owner
[[ -f "$release/index.html" && -f "$release/404.html" && -f "$release/robots.txt" ]] || { echo "Incomplete static build" >&2; exit 1; }
grep -qx 'Allow: /' "$release/robots.txt" || { echo "Public crawl access missing" >&2; exit 1; }
# Production releases must never accept a staging artifact. The build performs
# full page/header/sitemap regression checks before packaging this marker.
/usr/bin/node -e 'const p=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));if(p.environment!=="production"||p.canonicalOrigin!=="https://www.roofkingco.com")throw Error("Refusing a non-production indexing artifact")' "$release/build-policy.json"
grep -q '<meta name="robots" content="index, follow"' "$release/index.html" || { echo "Production homepage is not index eligible" >&2; exit 1; }
[[ ! -e "$release/wp-config.php" && ! -d "$release/node_modules" && ! -d "$release/src" ]] || { echo "Unexpected runtime or source files" >&2; exit 1; }
[[ -z "$(find "$release" -type l -print -quit)" ]] || { echo "Unexpected symlink in build" >&2; exit 1; }
find "$release" -type d -exec chmod 755 {} +
find "$release" -type f -exec chmod 644 {} +
[[ ! -e "$release/hud" ]] || { echo "Retired dashboard in release" >&2; exit 1; }
# Preserve the ACME challenge directory used for certificate renewal.
if [[ -d "$app_root/public_html/.well-known" ]]; then cp -a "$app_root/public_html/.well-known" "$release/"; fi
stamp=$(date -u +%Y%m%dT%H%M%SZ)
previous="$work/backups/web-root-$stamp"
mkdir "$previous"
shopt -s dotglob nullglob
phase=archiving
rollback() {
  status=$?
  if [[ $status -ne 0 ]]; then
    if [[ "$phase" == installing ]]; then
      failed="$work/releases/failed-$release_id-$stamp"
      mkdir -p "$failed"
      current=("$app_root/public_html/"*)
      if (( ${#current[@]} )); then mv -- "${current[@]}" "$failed/"; fi
    fi
    saved=("$previous/"*)
    if (( ${#saved[@]} )); then mv -- "${saved[@]}" "$app_root/public_html/"; fi
    echo "Deployment failed; previous files restored" >&2
  fi
}
trap rollback EXIT
current=("$app_root/public_html/"*)
if (( ${#current[@]} )); then mv -- "${current[@]}" "$previous/"; fi
phase=installing
incoming=("$release/"*)
mv -- "${incoming[@]}" "$app_root/public_html/"
phase=done
trap - EXIT
printf '%s\n' "$release_id" > "$work/current-commit"
printf '%s\n' "$previous" > "$work/previous-web-root"
# Retire only this application's managed reporting job. Keep recovery data private.
private="$app_root/private_html/roof-king-hud"
if [[ -d "$private" ]]; then
  [[ ! -L "$private" ]] || { echo "Unexpected private directory" >&2; exit 1; }
  exec 8>"$private/refresh.lock"
  flock -w 120 8
  recovery=$(mktemp -d "$work/backups/retired-reporting-XXXXXXXX")
  if ! LC_ALL=C crontab -l > "$recovery/before" 2>"$recovery/read-error"; then
    grep -q '^no crontab for ' "$recovery/read-error" || { echo "Could not inspect scheduled jobs" >&2; exit 1; }
  fi
  awk '
    /^# BEGIN ROOF KING HUD DAILY$/ { if (managed) exit 2; managed=1; next }
    /^# END ROOF KING HUD DAILY$/ { if (!managed) exit 2; managed=0; next }
    managed && /\/private_html\/roof-king-hud\/refresh-hud-daily[.]sh / {next}
    managed && /^# Two UTC hours / {next}
    {print}
    END {if (managed) exit 2}
  ' "$recovery/before" > "$recovery/after"
  if grep -q 'refresh-hud-daily[.]sh' "$recovery/after"; then
    echo 'Unrecognized reporting job, leaving crontab unchanged' >&2
    exit 1
  fi
  if ! cmp -s "$recovery/before" "$recovery/after"; then
    crontab -l > "$recovery/current"
    cmp -s "$recovery/before" "$recovery/current" || { echo 'Scheduled jobs changed during deployment' >&2; exit 1; }
    crontab - < "$recovery/after"
    crontab -l > "$recovery/verified"
    cmp -s "$recovery/after" "$recovery/verified" || { echo 'Scheduled job verification failed' >&2; exit 1; }
  fi
  mv -- "$private" "$recovery/reporting"
  echo "Retired reporting runtime and verified scheduled job removal"
fi
printf 'Deployed %s; previous web root retained at %s\n' "$release_id" "$previous"
