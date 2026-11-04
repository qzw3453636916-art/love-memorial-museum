$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$docs = Join-Path $root "docs"

New-Item -ItemType Directory -Force -Path $docs, (Join-Path $docs "assets\images"), (Join-Path $docs "assets\music") | Out-Null

Copy-Item -LiteralPath (Join-Path $root "index.html") -Destination (Join-Path $docs "index.html") -Force

$srcImages = Join-Path $root "assets\images"
if(Test-Path -LiteralPath $srcImages){
  Get-ChildItem -LiteralPath $srcImages -File | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $docs "assets\images") -Force
  }
}

$srcMusic = Join-Path $root "assets\music"
if(Test-Path -LiteralPath $srcMusic){
  Get-ChildItem -LiteralPath $srcMusic -File | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $docs "assets\music") -Force
  }
}

Set-Content -LiteralPath (Join-Path $docs ".nojekyll") -Value "" -NoNewline

Write-Host "[sync] root/index.html -> docs/index.html"
Write-Host "[sync] root/assets -> docs/assets"
Write-Host "[sync] done."