param([int]$Port = 4173)
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Output "Fitness Journey available at http://localhost:$Port/"
$types = @{
    ".html" = "text/html; charset=utf-8"
    ".js" = "text/javascript; charset=utf-8"
    ".css" = "text/css; charset=utf-8"
    ".svg" = "image/svg+xml"
    ".webmanifest" = "application/manifest+json"
}
try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        try {
            $relative = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart("/")
            if ([string]::IsNullOrWhiteSpace($relative)) { $relative = "index.html" }
            $path = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $relative.Replace("/", "\")))
            if (-not $path.StartsWith($root + "\", [StringComparison]::OrdinalIgnoreCase) -or -not [IO.File]::Exists($path)) {
                $context.Response.StatusCode = 404
                $bytes = [Text.Encoding]::UTF8.GetBytes("File not found.")
            } else {
                $extension = [IO.Path]::GetExtension($path)
                $context.Response.ContentType = $types[$extension]
                if (-not $context.Response.ContentType) { $context.Response.ContentType = "application/octet-stream" }
                $context.Response.Headers.Add("Cache-Control", "no-cache")
                $bytes = [IO.File]::ReadAllBytes($path)
            }
            $context.Response.ContentLength64 = $bytes.Length
            $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } catch {
            Write-Warning $_.Exception.Message
            $context.Response.StatusCode = 500
        } finally {
            $context.Response.Close()
        }
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
