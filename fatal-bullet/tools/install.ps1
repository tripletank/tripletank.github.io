# Installs or removes the GGO mods for Sword Art Online: Fatal Bullet.
# Run it through install.bat or uninstall.bat.
param(
    [string]$GamePath = "",
    [switch]$Uninstall,
    [switch]$Yes
)
$ErrorActionPreference = "Stop"
$source = Join-Path (Split-Path -Parent $PSScriptRoot) "Mods"
$modNames = @("GGO_PhotoMode", "GGO_BulletTime", "GGO_Chroma", "GGO_Scout")
$toolPage = "https://gamebanana.com/tools/25417"

# The folder that holds the game's real program, or $null.
function Find-Win64([string]$folder) {
    if (-not $folder) { return $null }
    $folder = $folder.Trim().Trim('"')
    if (-not (Test-Path -LiteralPath $folder)) { return $null }
    foreach ($tail in @("SAOFB/Binaries/Win64", "Binaries/Win64")) {
        $try = Join-Path $folder $tail
        if (Test-Path -LiteralPath $try) { return (Resolve-Path -LiteralPath $try).Path }
    }
    $full = (Resolve-Path -LiteralPath $folder).Path
    if ($full.TrimEnd('\', '/') -match 'SAOFB[\\/]Binaries[\\/]Win64$') { return $full }
    return $null
}

function Get-SteamFolders {
    $roots = @()
    foreach ($entry in @(
            @("HKCU:\Software\Valve\Steam", "SteamPath"),
            @("HKLM:\SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath"),
            @("HKLM:\SOFTWARE\Valve\Steam", "InstallPath"))) {
        try { $roots += (Get-ItemProperty -Path $entry[0] -ErrorAction Stop).($entry[1]) } catch { }
    }
    if ($env:GGO_STEAM) { $roots += $env:GGO_STEAM }
    $all = @()
    foreach ($root in $roots) {
        # A drive that isn't plugged in would make Join-Path fail.
        if (-not $root -or -not (Test-Path -LiteralPath $root)) { continue }
        $all += $root
        $list = Join-Path $root "steamapps/libraryfolders.vdf"
        if (Test-Path -LiteralPath $list) {
            foreach ($match in [regex]::Matches([IO.File]::ReadAllText($list), '"path"\s+"([^"]+)"')) {
                $all += $match.Groups[1].Value.Replace('\\', '\')
            }
        }
    }
    return $all | Select-Object -Unique
}

function Find-Game {
    foreach ($library in Get-SteamFolders) {
        if (-not (Test-Path -LiteralPath $library)) { continue }
        $common = Join-Path $library "steamapps/common"
        if (-not (Test-Path -LiteralPath $common)) { continue }
        foreach ($game in Get-ChildItem -LiteralPath $common -Directory) {
            $win64 = Join-Path $game.FullName "SAOFB/Binaries/Win64"
            if (Test-Path -LiteralPath $win64) { return $win64 }
        }
    }
    return $null
}

function Stop-Here([string]$text) {
    Write-Host ""
    Write-Host $text -ForegroundColor Yellow
    exit 1
}

if ($GamePath) {
    $win64 = Find-Win64 $GamePath
    if (-not $win64) { Stop-Here "That folder doesn't look like Fatal Bullet: $GamePath" }
} else {
    $win64 = Find-Game
    if (-not $win64) {
        Write-Host "Couldn't find Fatal Bullet by itself."
        Write-Host "In Steam, right-click the game, then Manage, then Browse local files."
        Write-Host "Copy that folder's address and paste it here."
        $win64 = Find-Win64 (Read-Host "Game folder")
        if (-not $win64) { Stop-Here "That folder doesn't look like Fatal Bullet. Nothing was changed." }
    }
}
Write-Host "Game found: $win64"

# UE4SS keeps its mods in ue4ss\Mods; older versions use Mods.
$mods = $null
foreach ($try in @("ue4ss/Mods", "Mods")) {
    $path = Join-Path $win64 $try
    if (Test-Path -LiteralPath $path) { $mods = (Resolve-Path -LiteralPath $path).Path; break }
}

if ($Uninstall) {
    if (-not $mods) { Stop-Here "UE4SS isn't installed here, so there is nothing to remove." }
    $targets = @()
    foreach ($name in $modNames) { $targets += (Join-Path $mods $name) }
    $targets += (Join-Path (Join-Path $mods "shared") "GGO")
    $targets = @($targets | Where-Object { Test-Path -LiteralPath $_ })
    if ($targets.Count -eq 0) { Write-Host "The GGO mods aren't installed."; exit 0 }
    Write-Host ""
    Write-Host "These folders will be deleted, with your settings and Scout reports in them:"
    foreach ($target in $targets) { Write-Host "  $target" }
    if (-not $Yes) {
        $answer = Read-Host "Type Y to delete them"
        if ($answer -notmatch '^[Yy]') { Write-Host "Nothing was changed."; exit 0 }
    }
    foreach ($target in $targets) { Remove-Item -LiteralPath $target -Recurse -Force }
    Write-Host "Removed. UE4SS and your other mods were left alone."
    exit 0
}

# Easy Anti-Cheat refuses UE4SS's loader file, and then the game won't start.
$gameRoot = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $win64))
if (Test-Path -LiteralPath (Join-Path $gameRoot "EasyAntiCheat")) {
    Write-Host ""
    Write-Host "This copy of the game uses Easy Anti-Cheat, which blocks UE4SS."
    Write-Host "These mods can't run without UE4SS, and the game won't start with it."
    Write-Host "If you already added UE4SS, remove dwmapi.dll and the ue4ss folder from:"
    Write-Host "  $win64"
    Stop-Here "Nothing was changed."
}

if (-not $mods) {
    Write-Host ""
    Write-Host "One thing is missing: UE4SS, the tool that loads these mods."
    Write-Host "Get the version made for Fatal Bullet from:"
    Write-Host "  $toolPage"
    Write-Host "Put its files in:"
    Write-Host "  $win64"
    if (-not $Yes) {
        Read-Host "Press Enter to open that page" | Out-Null
        try { Start-Process $toolPage } catch { }
    }
    Stop-Here "Then run install.bat again. Nothing was changed."
}

$kept = @()
foreach ($name in ($modNames + "shared/GGO")) {
    $from = Join-Path $source $name
    if (-not (Test-Path -LiteralPath $from)) { Stop-Here "Files are missing. Unzip the whole folder first, then try again." }
}
foreach ($name in ($modNames + "shared/GGO")) {
    $from = (Resolve-Path -LiteralPath (Join-Path $source $name)).Path
    $to = Join-Path $mods $name
    foreach ($file in Get-ChildItem -LiteralPath $from -Recurse -File) {
        $target = Join-Path $to $file.FullName.Substring($from.Length + 1)
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
        # Never overwrite settings the player has changed.
        if ($file.Name -eq "config.lua" -and (Test-Path -LiteralPath $target)) {
            $same = [IO.File]::ReadAllText($target) -eq [IO.File]::ReadAllText($file.FullName)
            if (-not $same) {
                $target = Join-Path (Split-Path -Parent $target) "config.new.lua"
                $kept += $name
            }
        }
        Copy-Item -LiteralPath $file.FullName -Destination $target -Force
    }
}

Write-Host ""
Write-Host "Installed to $mods" -ForegroundColor Green
if ($kept.Count -gt 0) {
    Write-Host "Kept your own settings for: $($kept -join ', ')"
    Write-Host "The newest defaults are beside them as config.new.lua."
}
Write-Host ""
Write-Host "Start the game, load your save, then:"
Write-Host "  F6  Bullet Time     F7  Photo Mode"
Write-Host "  F8  Chroma          F9  Scout report"
Write-Host "They only work offline."
exit 0
