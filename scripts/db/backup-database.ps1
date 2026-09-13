[CmdletBinding()]
param(
  [string]$OutputRoot = '.backups/database'
)

$ErrorActionPreference = 'Stop'

if (-not $env:SUPABASE_DB_URL) {
  throw 'SUPABASE_DB_URL is required. Use the Supabase Postgres connection string for the target environment.'
}

$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDump) {
  throw 'pg_dump was not found on PATH. Install PostgreSQL client tools before running this backup.'
}

$timestamp = (Get-Date).ToUniversalTime().ToString('yyyyMMdd_HHmmssZ')
$backupDirectory = Join-Path $OutputRoot $timestamp
New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null

$archivePath = Join-Path $backupDirectory 'database.dump'
$schemaPath = Join-Path $backupDirectory 'schema.sql'
$dataPath = Join-Path $backupDirectory 'data.sql'
$manifestPath = Join-Path $backupDirectory 'manifest.txt'

$commonArguments = @(
  '--dbname', $env:SUPABASE_DB_URL,
  '--no-owner',
  '--no-privileges'
)

& $pgDump.Source @commonArguments '--format=custom' '--file' $archivePath
& $pgDump.Source @commonArguments '--schema-only' '--file' $schemaPath
& $pgDump.Source @commonArguments '--data-only' '--inserts' '--file' $dataPath

$hashes = @($archivePath, $schemaPath, $dataPath) | ForEach-Object {
  $hash = Get-FileHash -Algorithm SHA256 -Path $_
  "$($hash.Hash)  $([IO.Path]::GetFileName($_))"
}

@(
  "created_at_utc=$timestamp"
  "repository=$((Get-Location).Path)"
  "git_commit=$((& git rev-parse HEAD 2>$null) -join '')"
  "pg_dump=$((& $pgDump.Source --version) -join '')"
  'files=' 
  $hashes
  ''
  'Restore archive with pg_restore against a disposable target first.'
  'This backup does not include Supabase Storage objects, public assets, secrets, or external services.'
) | Set-Content -Path $manifestPath -Encoding utf8

Write-Host "Database backup created at $backupDirectory"
Write-Host "Copy it to encrypted off-site storage. Do not commit it to Git."
