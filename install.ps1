<#
.SYNOPSIS
Installs diskette, the Markdown ticket board, from a GitHub release.

.DESCRIPTION
Downloads the archive for this system and the release's checksums.txt, checks the archive's SHA-256, and installs diskette.exe in the install folder, replacing an older copy there. Changes no shell profile, no registry key and no PATH.

Options, read from the environment:
  DISKETTE_VERSION      the version to install, such as 0.1.0 (default: the latest release)
  DISKETTE_INSTALL_DIR  the folder to install in (default: %LOCALAPPDATA%\Programs\diskette)
  DISKETTE_UNINSTALL    1 removes the Start menu shortcut, the notification registration and the login entry, and leaves diskette.exe (default: install)

.EXAMPLE
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
#>

& {
    $ErrorActionPreference = 'Stop'
    # The progress bar of Invoke-WebRequest slows a download many times over in Windows PowerShell 5.1.
    $ProgressPreference = 'SilentlyContinue'
    # .NET Framework may default to TLS 1.0, which GitHub refuses.
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

    # Downloads $Url to $Path. A 404 throws $NotFound when it is given, and any other failure throws a download error.
    function Invoke-Download {
        param([string]$Url, [string]$Path, [string]$NotFound)
        try {
            Invoke-WebRequest -Uri $Url -OutFile $Path -UseBasicParsing
        } catch {
            if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 404 -and $NotFound) { throw $NotFound }
            throw "Download failed: $Url"
        }
    }

    # Renames $From to $To, and tries again for up to 10 seconds while another process, such as a virus scanner, holds the file.
    function Move-Binary {
        param([string]$From, [string]$To)
        $deadline = (Get-Date).AddSeconds(10)
        while ($true) {
            try {
                [IO.File]::Move($From, $To)
                return
            } catch [IO.FileNotFoundException] {
                throw
            } catch [IO.IOException], [UnauthorizedAccessException] {
                if ((Get-Date) -ge $deadline) { throw }
                Start-Sleep -Milliseconds 100
            }
        }
    }

    $releases = 'https://github.com/lioneil/diskette/releases'
    $tmp = $null
    $staged = $null
    try {
        if ($IsWindows -eq $false) {
            throw 'Unsupported platform: run install.sh on Linux and macOS'
        }
        $shortcut = Join-Path ([Environment]::GetFolderPath('Programs')) 'Diskette.lnk'
        if ($env:DISKETTE_UNINSTALL -eq '1') {
            $removed = $false
            if (Test-Path -LiteralPath $shortcut) {
                Remove-Item -LiteralPath $shortcut -Force
                Write-Output "Removed $shortcut"
                $removed = $true
            }
            # The notification library registers this key on the first notification the tray shows.
            $appId = 'HKCU:\Software\Classes\AppUserModelId\Diskette'
            if (Test-Path -LiteralPath $appId) {
                Remove-Item -LiteralPath $appId -Recurse -Force
                Write-Output "Removed $appId"
                $removed = $true
            }
            # The tray's Start at login item writes this value.
            $run = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
            if (Get-ItemProperty -LiteralPath $run -Name 'Diskette' -ErrorAction SilentlyContinue) {
                Remove-ItemProperty -LiteralPath $run -Name 'Diskette'
                Write-Output "Removed $run\Diskette"
                $removed = $true
            }
            if (-not $removed) {
                Write-Output 'No launcher is installed'
            }
            return
        }
        # A 32-bit PowerShell on 64-bit Windows reports the real architecture in PROCESSOR_ARCHITEW6432.
        $osArch = $env:PROCESSOR_ARCHITEW6432
        if (-not $osArch) { $osArch = $env:PROCESSOR_ARCHITECTURE }
        switch ($osArch) {
            'AMD64' { $arch = 'amd64' }
            'ARM64' { $arch = 'arm64' }
            default { throw "Unsupported platform: Windows $osArch" }
        }

        $tmp = Join-Path ([IO.Path]::GetTempPath()) ([IO.Path]::GetRandomFileName())
        New-Item -ItemType Directory -Path $tmp | Out-Null

        $requested = "$env:DISKETTE_VERSION"
        if ($requested.StartsWith('v')) { $requested = $requested.Substring(1) }
        if ($requested) {
            $checksumsUrl = "$releases/download/v$requested/checksums.txt"
            $notFound = "Release $requested was not found"
        } else {
            $checksumsUrl = "$releases/latest/download/checksums.txt"
            $notFound = 'No release was found'
        }
        $checksumsPath = Join-Path $tmp 'checksums.txt'
        Invoke-Download -Url $checksumsUrl -Path $checksumsPath -NotFound $notFound

        $suffix = "_windows_$arch.zip"
        $archive = $null
        $expected = $null
        foreach ($line in Get-Content -LiteralPath $checksumsPath) {
            $fields = $line.Trim() -split '\s+', 2
            if ($fields.Count -eq 2 -and $fields[1] -like "diskette_*$suffix") {
                $expected = $fields[0]
                $archive = $fields[1]
                break
            }
        }
        if (-not $archive) {
            if ($requested) { throw "Release $requested has no archive for windows/$arch" }
            throw "The latest release has no archive for windows/$arch"
        }
        $version = $archive.Substring('diskette_'.Length)
        $version = $version.Substring(0, $version.Length - $suffix.Length)

        Write-Output "Downloading diskette $version for windows/$arch"
        $archiveUrl = "$releases/download/v$version/$archive"
        $archivePath = Join-Path $tmp $archive
        Invoke-Download -Url $archiveUrl -Path $archivePath -NotFound ''

        $actual = (Get-FileHash -Algorithm SHA256 -LiteralPath $archivePath).Hash.ToLowerInvariant()
        if ($actual -ne $expected) { throw "Checksum mismatch: expected $expected, got $actual" }
        Write-Output 'Checksum OK'

        $unpacked = Join-Path $tmp 'unpacked'
        # Expand-Archive draws a progress bar that $ProgressPreference does not silence.
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [IO.Compression.ZipFile]::ExtractToDirectory($archivePath, $unpacked)

        $dir = $env:DISKETTE_INSTALL_DIR
        if (-not $dir) { $dir = Join-Path $env:LOCALAPPDATA 'Programs\diskette' }
        $dir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($dir)
        $exe = Join-Path $dir 'diskette.exe'
        $staged = "$exe.new"
        try {
            New-Item -ItemType Directory -Force -Path $dir | Out-Null
            Copy-Item -LiteralPath (Join-Path $unpacked 'diskette.exe') -Destination $staged -Force
        } catch {
            throw "Cannot write to ${dir}: run again with DISKETTE_INSTALL_DIR set to a folder you own"
        }
        # Windows refuses to overwrite a program that is running, and allows renaming it. A copy from an earlier upgrade may still run, so the old one takes the first free name of .old, .old.1, .old.2 and so on, which diskette removes on a later run.
        $aside = $null
        try {
            if (Test-Path -LiteralPath $exe) {
                $aside = "$exe.old"
                for ($n = 1; ; $n++) {
                    Remove-Item -LiteralPath $aside -Force -ErrorAction SilentlyContinue
                    if (-not (Test-Path -LiteralPath $aside)) { break }
                    $aside = "$exe.old.$n"
                }
                Move-Binary -From $exe -To $aside
            }
            Move-Binary -From $staged -To $exe
        } catch {
            $cause = $_.Exception.GetBaseException().Message
            if ($aside -and -not (Test-Path -LiteralPath $exe)) {
                try { Move-Binary -From $aside -To $exe } catch { throw "Cannot replace ${exe}: the old version is at $aside, run again to install the new one" }
            }
            throw "Cannot replace ${exe}: $cause"
        } finally {
            # Ctrl+C skips the catch block and runs this one.
            if ($aside -and -not (Test-Path -LiteralPath $exe)) { Move-Item -LiteralPath $aside -Destination $exe -ErrorAction SilentlyContinue }
        }

        Write-Output "Installed $exe"
        $printed = & $exe --version
        if ($LASTEXITCODE -ne 0) { throw "$exe did not run" }
        Write-Output $printed

        # A copy that still runs cannot be removed. Earlier versions of this script left copies named ~RF<hex>.TMP when they replaced a running program.
        $old = @(Get-ChildItem -LiteralPath $dir -Force | Where-Object { $_.Name -match '^diskette\.exe(\.old(\.\d+)?|~RF[0-9a-f]+\.TMP)$' })
        $old | Remove-Item -Force -ErrorAction SilentlyContinue
        if ($old | Where-Object { Test-Path -LiteralPath $_.FullName }) {
            Write-Output 'Running boards and agents using diskette mcp keep the old version until you restart them. The tray restarts itself.'
        }

        # Saving over an existing shortcut replaces it. The minimized window hides the console that a Start menu launch gives the command, which closes when the command has started the tray.
        $link = (New-Object -ComObject WScript.Shell).CreateShortcut($shortcut)
        $link.TargetPath = $exe
        $link.Arguments = 'tray'
        $link.WorkingDirectory = $dir
        $link.WindowStyle = 7
        $link.Description = 'Show the running boards in the system tray'
        $link.Save()
        Write-Output "Installed $shortcut"

        $folders = $env:Path -split ';' | ForEach-Object { $_.TrimEnd('\') }
        if ($folders -notcontains $dir.TrimEnd('\')) {
            Write-Output "Add $dir to your PATH to run diskette from anywhere."
        }
    } catch {
        [Console]::Error.WriteLine($_.Exception.Message)
        # Through irm | iex this runs in the caller's session, where exit would close the window.
        if ($PSCommandPath) { exit 1 }
    } finally {
        if ($staged) { Remove-Item -LiteralPath $staged -Force -ErrorAction SilentlyContinue }
        if ($tmp -and (Test-Path -LiteralPath $tmp)) { Remove-Item -LiteralPath $tmp -Recurse -Force }
    }
}
