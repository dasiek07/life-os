# Generates the Life OS icons (an orbit with a glowing "now" dot) next to this script.
Add-Type -AssemblyName System.Drawing
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path

function New-LifeIcon([int]$size, [bool]$full) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)
  $bg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 8, 8, 11))
  if ($full) { $g.FillRectangle($bg, 0, 0, $size, $size) }
  else {
    $r = [single]($size * 0.23); $pad = [single]($size * 0.04); $w = [single]($size - 2 * $pad)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($pad, $pad, 2*$r, 2*$r, 180, 90); $path.AddArc($pad + $w - 2*$r, $pad, 2*$r, 2*$r, 270, 90)
    $path.AddArc($pad + $w - 2*$r, $pad + $w - 2*$r, 2*$r, 2*$r, 0, 90); $path.AddArc($pad, $pad + $w - 2*$r, 2*$r, 2*$r, 90, 90)
    $path.CloseFigure(); $g.FillPath($bg, $path)
  }
  $s = if ($full) { 0.72 } else { 1.0 }
  $c = $size / 2; $R = $size * 0.30 * $s
  # faint full orbit
  $pen0 = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(60, 255, 255, 255)), ([single]([Math]::Max(1, $size * 0.035 * $s)))
  $g.DrawEllipse($pen0, [single]($c - $R), [single]($c - $R), [single](2 * $R), [single](2 * $R))
  # bright arcs = plan blocks
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ([single]([Math]::Max(1.5, $size * 0.07 * $s)))
  $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
  $g.DrawArc($pen, [single]($c - $R), [single]($c - $R), [single](2 * $R), [single](2 * $R), -80, 70)
  $g.DrawArc($pen, [single]($c - $R), [single]($c - $R), [single](2 * $R), [single](2 * $R), 25, 95)
  $g.DrawArc($pen, [single]($c - $R), [single]($c - $R), [single](2 * $R), [single](2 * $R), 160, 55)
  # glowing now-dot
  $a = [Math]::PI * 235 / 180; $dx = $c + [Math]::Cos($a) * $R; $dy = $c + [Math]::Sin($a) * $R
  for ($i = 5; $i -ge 1; $i--) {
    $rr = $size * (0.035 + 0.025 * $i) * $s
    $glow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb([int](22 + 6 * (5 - $i)), 210, 225, 255))
    $g.FillEllipse($glow, [single]($dx - $rr), [single]($dy - $rr), [single](2 * $rr), [single](2 * $rr))
  }
  $dr = $size * 0.075 * $s
  $g.FillEllipse([System.Drawing.Brushes]::White, [single]($dx - $dr), [single]($dy - $dr), [single](2 * $dr), [single](2 * $dr))
  # center dot
  $cr = $size * 0.035 * $s
  $g.FillEllipse((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(200, 255, 255, 255))), [single]($c - $cr), [single]($c - $cr), [single](2 * $cr), [single](2 * $cr))
  $g.Dispose()
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
  return ,$ms.ToArray()
}

[IO.File]::WriteAllBytes((Join-Path $dir 'icon.png'), (New-LifeIcon 256 $false))
[IO.File]::WriteAllBytes((Join-Path $dir 'icon-192.png'), (New-LifeIcon 192 $false))
[IO.File]::WriteAllBytes((Join-Path $dir 'icon-512.png'), (New-LifeIcon 512 $false))
[IO.File]::WriteAllBytes((Join-Path $dir 'icon-maskable.png'), (New-LifeIcon 512 $true))

# ICO with embedded PNG images
$sizes = 16, 24, 32, 48, 64, 128, 256
$imgs = $sizes | ForEach-Object { ,(New-LifeIcon $_ $false) }
$out = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter $out
$bw.Write([uint16]0); $bw.Write([uint16]1); $bw.Write([uint16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $sz = $sizes[$i]; $len = $imgs[$i].Length
  $bw.Write([byte]($sz % 256)); $bw.Write([byte]($sz % 256)); $bw.Write([byte]0); $bw.Write([byte]0)
  $bw.Write([uint16]1); $bw.Write([uint16]32); $bw.Write([uint32]$len); $bw.Write([uint32]$offset)
  $offset += $len
}
foreach ($img in $imgs) { $bw.Write($img) }
$bw.Flush()
[IO.File]::WriteAllBytes((Join-Path $dir 'lifeos.ico'), $out.ToArray())
"Icons written to $dir"
