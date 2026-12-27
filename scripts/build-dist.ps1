# Builds the ready-to-publish app into dist/ (website + source for the Windows installer).
# Run automatically by GitHub Actions; locally: powershell -File scripts/build-dist.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$dist = Join-Path $root 'dist'
if (Test-Path $dist) { Remove-Item $dist -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $dist 'js') | Out-Null
$files = 'index.html', 'styles.css', 'config.js', 'manifest.webmanifest', 'manifest-tablet.webmanifest', 'sw.js', 'icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'lifeos.ico'
foreach ($f in $files) { Copy-Item (Join-Path $root $f) (Join-Path $dist $f) }
Copy-Item (Join-Path $root 'js/*.js') (Join-Path $dist 'js')
# new cache version -> phones and computers fetch the fresh files
$ver = 'lifeos-' + (Get-Date -Format 'yyyyMMddHHmmss')
$utf8 = New-Object System.Text.UTF8Encoding $false
$sw = Join-Path $dist 'sw.js'
[IO.File]::WriteAllText($sw, ([IO.File]::ReadAllText($sw, $utf8) -replace "lifeos-dev", $ver), $utf8)
# version in every file address -> the browser can never mix old and new files
$ix = Join-Path $dist 'index.html'
$html = [IO.File]::ReadAllText($ix, $utf8)
$html = $html -replace 'href="styles\.css"', "href=""styles.css?v=$ver""" -replace 'src="(config\.js|js/[a-z]+\.js)"', "src=""`$1?v=$ver""" -replace '<meta name="lo-version" content="dev">', "<meta name=""lo-version"" content=""$ver"">"
[IO.File]::WriteAllText($ix, $html, $utf8)
# the open app checks this file and reloads itself when a new version is out
[IO.File]::WriteAllText((Join-Path $dist 'version.json'), "{""v"":""$ver""}", $utf8)
New-Item -ItemType File -Path (Join-Path $dist '.nojekyll') -Force | Out-Null
"dist ready ($ver)"
