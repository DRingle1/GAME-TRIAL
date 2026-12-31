$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath($PSScriptRoot)
$source = Join-Path $PSScriptRoot 'server\MultiplayerServer.cs'
$prefix = if ([string]::IsNullOrWhiteSpace($env:PETWORLD_LISTEN_PREFIX)) {
    'http://localhost:8081/'
} else {
    $env:PETWORLD_LISTEN_PREFIX
}

Write-Output 'Starting Pet World multiplayer server'
Add-Type -Path $source -ReferencedAssemblies 'System.Web.Extensions'
[PetWorld.MultiplayerServer]::Start($root, $prefix)
