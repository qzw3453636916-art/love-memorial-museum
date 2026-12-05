$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$docs = Join-Path $root "docs"

$rootIndex = Join-Path $root "index.html"
if(-not (Test-Path -LiteralPath $rootIndex -PathType Leaf)){
  throw "Missing source file: $rootIndex"
}

function Sync-AssetDir {
  param([string]$SrcDir, [string]$DstDir)
  New-Item -ItemType Directory -Force -Path $DstDir | Out-Null

  $expected = @{}
  if(Test-Path -LiteralPath $SrcDir){
    Get-ChildItem -LiteralPath $SrcDir -Recurse -File | ForEach-Object {
      $rel = $_.FullName.Substring($SrcDir.Length).TrimStart('\', '/')
      $expected[$rel] = $true
      $target = Join-Path $DstDir $rel
      $targetDir = Split-Path -Parent $target
      if(-not (Test-Path -LiteralPath $targetDir)){
        New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
      }
      Copy-Item -LiteralPath $_.FullName -Destination $target -Force
    }
  }

  Get-ChildItem -LiteralPath $DstDir -Recurse -File | ForEach-Object {
    $rel = $_.FullName.Substring($DstDir.Length).TrimStart('\', '/')
    if(-not $expected.ContainsKey($rel)){
      Remove-Item -LiteralPath $_.FullName -Force
    }
  }

  Get-ChildItem -LiteralPath $DstDir -Recurse -Directory | Sort-Object { $_.FullName.Length } -Descending | ForEach-Object {
    if(-not (Get-ChildItem -LiteralPath $_.FullName -Force)){
      Remove-Item -LiteralPath $_.FullName -Force
    }
  }
}

New-Item -ItemType Directory -Force -Path $docs | Out-Null
Copy-Item -LiteralPath $rootIndex -Destination (Join-Path $docs "index.html") -Force

Sync-AssetDir -SrcDir (Join-Path $root "assets\images") -DstDir (Join-Path $docs "assets\images")
Sync-AssetDir -SrcDir (Join-Path $root "assets\music")  -DstDir (Join-Path $docs "assets\music")

Set-Content -LiteralPath (Join-Path $docs ".nojekyll") -Value "" -NoNewline

Write-Host "[sync] root/index.html -> docs/index.html"
Write-Host "[sync] root/assets -> docs/assets (mirrored)"
Write-Host "[sync] done."
