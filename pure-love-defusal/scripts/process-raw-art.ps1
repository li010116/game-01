<#
  Slices and optimizes raw AI artwork from raw-art/ into lightweight Bilibili Toy assets under assets/art/.
  Uses built-in Windows System.Drawing (zero external dependencies).
#>
Add-Type -AssemblyName System.Drawing

$Root = Split-Path -Parent $PSScriptRoot
$RawDir = Join-Path $Root "raw-art"
$OutDir = Join-Path $Root "assets\art"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$JpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" } | Select-Object -First 1

function Save-Jpeg {
  param([System.Drawing.Bitmap]$Bitmap, [string]$Path, [long]$Quality = 85)
  $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, $Quality)
  $Bitmap.Save($Path, $JpegCodec, $ep)
  $ep.Dispose()
}

function Resize-Region {
  param(
    [System.Drawing.Bitmap]$Src,
    [int]$SrcX, [int]$SrcY, [int]$SrcW, [int]$SrcH,
    [int]$DstW, [int]$DstH,
    [bool]$KeepAlpha = $true
  )
  $fmt = if ($KeepAlpha) { [System.Drawing.Imaging.PixelFormat]::Format32bppArgb } else { [System.Drawing.Imaging.PixelFormat]::Format24bppRgb }
  $dst = New-Object System.Drawing.Bitmap($DstW, $DstH, $fmt)
  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  if (-not $KeepAlpha) {
    $g.Clear([System.Drawing.Color]::White)
  } else {
    $g.Clear([System.Drawing.Color]::Transparent)
  }
  $dstRect = New-Object System.Drawing.Rectangle(0, 0, $DstW, $DstH)
  $srcRect = New-Object System.Drawing.Rectangle($SrcX, $SrcY, $SrcW, $SrcH)
  $g.DrawImage($Src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  return $dst
}

# 1. Standing sprite -> assets/art/standing.png (max height 900, preserve aspect + alpha)
$standingSrc = Join-Path $RawDir "01_standing.png"
if (Test-Path $standingSrc) {
  $bmp = [System.Drawing.Bitmap]::new($standingSrc)
  $targetH = 840
  $targetW = [int][Math]::Round($bmp.Width * ($targetH / $bmp.Height))
  $out = Resize-Region -Src $bmp -SrcX 0 -SrcY 0 -SrcW $bmp.Width -SrcH $bmp.Height -DstW $targetW -DstH $targetH -KeepAlpha $true
  $out.Save((Join-Path $OutDir "standing.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $out.Dispose(); $bmp.Dispose()
}

# 2. 4x2 Expression Grid -> 8 x 300x300 JPG
$exprSrc = Join-Path $RawDir "02_expr_grid.png"
if (Test-Path $exprSrc) {
  $bmp = [System.Drawing.Bitmap]::new($exprSrc)
  $cellW = [int][Math]::Floor($bmp.Width / 4)
  $cellH = [int][Math]::Floor($bmp.Height / 2)
  $names = @(
    "expr-happy.jpg", "expr-blush.jpg", "expr-pout.jpg", "expr-panic.jpg",
    "expr-cry.jpg",   "expr-shock.jpg", "expr-smug.jpg", "expr-love.jpg"
  )
  for ($r = 0; $r -lt 2; $r++) {
    for ($c = 0; $c -lt 4; $c++) {
      $idx = $r * 4 + $c
      $out = Resize-Region -Src $bmp -SrcX ($c * $cellW) -SrcY ($r * $cellH) -SrcW $cellW -SrcH $cellH -DstW 300 -DstH 300 -KeepAlpha $false
      Save-Jpeg -Bitmap $out -Path (Join-Path $OutDir $names[$idx]) -Quality 86
      $out.Dispose()
    }
  }
  $bmp.Dispose()
}

# 3. 2x2 Chibi Grid -> 4 x 360x360 transparent PNG
$chibiSrc = Join-Path $RawDir "03_chibi_grid.png"
if (Test-Path $chibiSrc) {
  $bmp = [System.Drawing.Bitmap]::new($chibiSrc)
  $cellW = [int][Math]::Floor($bmp.Width / 2)
  $cellH = [int][Math]::Floor($bmp.Height / 2)
  $names = @("chibi-welcome.png", "chibi-cheer.png", "chibi-panic.png", "chibi-blush.png")
  for ($r = 0; $r -lt 2; $r++) {
    for ($c = 0; $c -lt 2; $c++) {
      $idx = $r * 2 + $c
      $out = Resize-Region -Src $bmp -SrcX ($c * $cellW) -SrcY ($r * $cellH) -SrcW $cellW -SrcH $cellH -DstW 360 -DstH 360 -KeepAlpha $true
      $out.Save((Join-Path $OutDir $names[$idx]), [System.Drawing.Imaging.ImageFormat]::Png)
      $out.Dispose()
    }
  }
  $bmp.Dispose()
}

# 4. Rival blonde sprite -> assets/art/rival-blonde.png (max width 420, preserve alpha)
$rivalSrc = Join-Path $RawDir "07_rival_blonde.png"
if (Test-Path $rivalSrc) {
  $bmp = [System.Drawing.Bitmap]::new($rivalSrc)
  $targetW = 420
  $targetH = [int][Math]::Round($bmp.Height * ($targetW / $bmp.Width))
  $out = Resize-Region -Src $bmp -SrcX 0 -SrcY 0 -SrcW $bmp.Width -SrcH $bmp.Height -DstW $targetW -DstH $targetH -KeepAlpha $true
  $out.Save((Join-Path $OutDir "rival-blonde.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $out.Dispose(); $bmp.Dispose()
}

# 5. Three Vertical Backgrounds -> 720px wide JPG (quality 82)
$bgs = @(
  @{ Src = "04_bg_sakura.png";    Dst = "bg-sakura.jpg" },
  @{ Src = "05_bg_sunset.png";    Dst = "bg-sunset.jpg" },
  @{ Src = "06_bg_fireworks.png"; Dst = "bg-fireworks.jpg" }
)
foreach ($bg in $bgs) {
  $p = Join-Path $RawDir $bg.Src
  if (Test-Path $p) {
    $bmp = [System.Drawing.Bitmap]::new($p)
    $targetW = 720
    $targetH = [int][Math]::Round($bmp.Height * ($targetW / $bmp.Width))
    $out = Resize-Region -Src $bmp -SrcX 0 -SrcY 0 -SrcW $bmp.Width -SrcH $bmp.Height -DstW $targetW -DstH $targetH -KeepAlpha $false
    Save-Jpeg -Bitmap $out -Path (Join-Path $OutDir $bg.Dst) -Quality 82
    $out.Dispose(); $bmp.Dispose()
  }
}

Write-Host "=== Processed assets/art/ summary ==="
$total = 0
Get-ChildItem $OutDir -File | Where-Object { $_.Extension -in @('.png', '.jpg', '.jpeg', '.webp') } | Sort-Object Name | ForEach-Object {
  $kb = [Math]::Round($_.Length / 1024, 1)
  $total += $_.Length
  Write-Host ("  {0,-20} {1,6} KB" -f $_.Name, $kb)
}
Write-Host ("Total art payload: {0} KB" -f [Math]::Round($total / 1024, 1))
