$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\')
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://localhost:8080/')

Write-Output 'Starting Pet World server'
$probeResponse = $null
try {
    $probeRequest = [System.Net.HttpWebRequest]::Create('http://localhost:8080/')
    $probeRequest.Timeout = 1500
    $probeResponse = $probeRequest.GetResponse()
    $reader = New-Object System.IO.StreamReader($probeResponse.GetResponseStream())
    try {
        $page = $reader.ReadToEnd()
    } finally {
        $reader.Dispose()
    }

    if ($page.Contains('<title>Pet World 3D v36</title>') -and $page.Contains('game.js')) {
        Write-Output 'Listening at http://localhost:8080/'
        return
    }
} catch [System.Net.WebException] {
    if ($_.Exception.Response) {
        $_.Exception.Response.Close()
    }
} finally {
    if ($probeResponse) {
        $probeResponse.Close()
    }
}

$listener.Start()
Write-Output 'Listening at http://localhost:8080/'

$contentTypes = @{
    '.css'  = 'text/css; charset=utf-8'
    '.html' = 'text/html; charset=utf-8'
    '.js'   = 'text/javascript; charset=utf-8'
}

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $response = $context.Response

        try {
            if ($context.Request.HttpMethod -notin @('GET', 'HEAD')) {
                $response.StatusCode = 405
                continue
            }

            $relativePath = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart('/'))
            if ([string]::IsNullOrWhiteSpace($relativePath)) {
                $relativePath = 'index.html'
            }

            $filePath = [IO.Path]::GetFullPath((Join-Path $root $relativePath))
            if (-not $filePath.StartsWith($root + '\', [StringComparison]::OrdinalIgnoreCase)) {
                $response.StatusCode = 403
                continue
            }
            if (-not (Test-Path -LiteralPath $filePath -PathType Leaf)) {
                $response.StatusCode = 404
                continue
            }

            $extension = [IO.Path]::GetExtension($filePath).ToLowerInvariant()
            $response.ContentType = if ($contentTypes.ContainsKey($extension)) {
                $contentTypes[$extension]
            } else {
                'application/octet-stream'
            }

            $bytes = [IO.File]::ReadAllBytes($filePath)
            $response.ContentLength64 = $bytes.Length
            if ($context.Request.HttpMethod -eq 'GET') {
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            }
        } catch {
            Write-Error "Request failed: $($_.Exception.Message)"
            $response.StatusCode = 500
        } finally {
            $response.Close()
        }
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
