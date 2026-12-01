<#
  Optimizes raw Codex-generated artwork in raw-art/ into lightweight Bilibili Toy assets under assets/art/.
  Zero external dependencies (uses built-in Windows System.Drawing).
  Includes automatic transparent-alpha tight-crop for enemy sprites so every monster fills its canvas uniformly!
#>
Add-Type -AssemblyName System.Drawing

$Root = Split-Path -Parent $PSScriptRoot
$RawDir = Join-Path $Root "raw-art"
$OutDir = Join-Path $Root "assets\art"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$JpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" } | Select-Object -First 1

function Save-Jpeg {
  param([System.Drawing.Bitmap]$Bitmap, [string]$Path, [long]$Quality = 83)
  $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, $Quality)
  $Bitmap.Save($Path, $JpegCodec, $ep)
  $ep.Dispose()
}

function Resize-Img {
  param([string]$SrcPath, [int]$MaxDim, [bool]$KeepAlpha = $true)
  $src = [System.Drawing.Bitmap]::new($SrcPath)
  $scale = [Math]::Min(1.0, $MaxDim / [Math]::Max($src.Width, $src.Height))
  $dw = [Math]::Max(1, [int][Math]::Round($src.Width * $scale))
  $dh = [Math]::Max(1, [int][Math]::Round($src.Height * $scale))
  $fmt = if ($KeepAlpha) { [System.Drawing.Imaging.PixelFormat]::Format32bppArgb } else { [System.Drawing.Imaging.PixelFormat]::Format24bppRgb }
  $dst = New-Object System.Drawing.Bitmap($dw, $dh, $fmt)
  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear($(if ($KeepAlpha) { [System.Drawing.Color]::Transparent } else { [System.Drawing.Color]::Black }))
  $g.DrawImage($src, 0, 0, $dw, $dh)
  $g.Dispose()
  $src.Dispose()
  return $dst
}

function Save-TightSpriteRegion {
  param(
    [System.Drawing.Bitmap]$Src,
    [int]$Rx, [int]$Ry, [int]$Rw, [int]$Rh,
    [int]$OutSize,
    [string]$DstPath
  )
  # Scan alpha bounding box inside region (stride 2 for speed)
  $minX = $Rx + $Rw; $minY = $Ry + $Rh; $maxX = $Rx; $maxY = $Ry
  for ($y = $Ry; $y -lt ($Ry + $Rh); $y += 2) {
    for ($x = $Rx; $x -lt ($Rx + $Rw); $x += 2) {
      if ($Src.GetPixel($x, $y).A -gt 18) {
        if ($x -lt $minX) { $minX = $x }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }
  if ($maxX -le $minX -or $maxY -le $minY) {
    $minX = $Rx; $minY = $Ry; $maxX = $Rx + $Rw - 1; $maxY = $Ry + $Rh - 1
  } else {
    $minX = [Math]::Max($Rx, $minX - 6)
    $minY = [Math]::Max($Ry, $minY - 6)
    $maxX = [Math]::Min($Rx + $Rw - 1, $maxX + 6)
    $maxY = [Math]::Min($Ry + $Rh - 1, $maxY + 6)
  }

  $cw = $maxX - $minX + 1
  $ch = $maxY - $minY + 1
  $pad = [int][Math]::Round($OutSize * 0.05)
  $avail = $OutSize - $pad * 2
  $scale = [Math]::Min($avail / $cw, $avail / $ch)
  $dw = [int][Math]::Round($cw * $scale)
  $dh = [int][Math]::Round($ch * $scale)
  $dx = [int][Math]::Floor(($OutSize - $dw) / 2)
  $dy = [int][Math]::Floor(($OutSize - $dh) / 2)

  $dst = New-Object System.Drawing.Bitmap($OutSize, $OutSize, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.DrawImage($Src, (New-Object System.Drawing.Rectangle($dx, $dy, $dw, $dh)), (New-Object System.Drawing.Rectangle($minX, $minY, $cw, $ch)), [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $dst.Save($DstPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $dst.Dispose()
}

# 1. Core character, boss, cut-in, and backgrounds
$jobs = @(
  @{ Src = "01_rin_standing.png"; Dst = "rin-standing.png"; Max = 860;  Alpha = $true;  Jpg = $false },
  @{ Src = "02_rin_chibi.png";    Dst = "rin-chibi.png";    Max = 360;  Alpha = $true;  Jpg = $false },
  @{ Src = "03_rin_cutin.png";    Dst = "rin-cutin.jpg";    Max = 960;  Alpha = $false; Jpg = $true  },
  @{ Src = "04_boss_witch.png";   Dst = "boss-witch.png";   Max = 440;  Alpha = $true;  Jpg = $false },
  @{ Src = "05_bg_arena.png";     Dst = "bg-arena.jpg";     Max = 1180; Alpha = $false; Jpg = $true  },
  @{ Src = "06_bg_title.png";     Dst = "bg-title.jpg";     Max = 1180; Alpha = $false; Jpg = $true  }
)

foreach ($j in $jobs) {
  $sp = Join-Path $RawDir $j.Src
  if (-not (Test-Path $sp)) { continue }
  $out = Resize-Img -SrcPath $sp -MaxDim $j.Max -KeepAlpha $j.Alpha
  $dp = Join-Path $OutDir $j.Dst
  if ($j.Jpg) { Save-Jpeg -Bitmap $out -Path $dp -Quality 83 }
  else { $out.Save($dp, [System.Drawing.Imaging.ImageFormat]::Png) }
  $out.Dispose()
}

# 2. Slice 2x2 Enemy Grid -> 4 tight-cropped 168x168 transparent PNGs
$gridPath = Join-Path $RawDir "07_enemies_grid.png"
if (Test-Path $gridPath) {
  $gbmp = [System.Drawing.Bitmap]::new($gridPath)
  $hw = [int][Math]::Floor($gbmp.Width / 2)
  $hh = [int][Math]::Floor($gbmp.Height / 2)
  Save-TightSpriteRegion -Src $gbmp -Rx 0   -Ry 0   -Rw $hw -Rh $hh -OutSize 168 -DstPath (Join-Path $OutDir "enemy-slime.png")
  Save-TightSpriteRegion -Src $gbmp -Rx $hw -Ry 0   -Rw $hw -Rh $hh -OutSize 168 -DstPath (Join-Path $OutDir "enemy-bat.png")
  Save-TightSpriteRegion -Src $gbmp -Rx 0   -Ry $hh -Rw $hw -Rh $hh -OutSize 168 -DstPath (Join-Path $OutDir "enemy-knight.png")
  Save-TightSpriteRegion -Src $gbmp -Rx $hw -Ry $hh -Rw $hw -Rh $hh -OutSize 168 -DstPath (Join-Path $OutDir "enemy-caster.png")
  $gbmp.Dispose()
}

# 3. Single Enemy Imp -> tight-cropped 168x168 transparent PNG
$impPath = Join-Path $RawDir "08_enemy_imp.png"
if (Test-Path $impPath) {
  $ibmp = [System.Drawing.Bitmap]::new($impPath)
  Save-TightSpriteRegion -Src $ibmp -Rx 0 -Ry 0 -Rw $ibmp.Width -Rh $ibmp.Height -OutSize 168 -DstPath (Join-Path $OutDir "enemy-imp.png")
  $ibmp.Dispose()
}

# 4. Slice 3 x (4x2) RPG Icon Sheets -> 24 crisp 144x144 JPG icons (~10KB each)
function Slice-IconSheet {
  param([string]$SrcName, [string[]]$OutNames)
  $p = Join-Path $RawDir $SrcName
  if (-not (Test-Path $p)) { return }
  $bmp = [System.Drawing.Bitmap]::new($p)
  $cw = [int][Math]::Floor($bmp.Width / 4)
  $ch = [int][Math]::Floor($bmp.Height / 2)
  # Slight 3% inner trim avoids any faint seam line between adjacent grid cells
  $trimX = [int][Math]::Round($cw * 0.025)
  $trimY = [int][Math]::Round($ch * 0.025)
  for ($r = 0; $r -lt 2; $r++) {
    for ($c = 0; $c -lt 4; $c++) {
      $idx = $r * 4 + $c
      if ($idx -ge $OutNames.Length) { continue }
      $dst = New-Object System.Drawing.Bitmap(144, 144, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
      $g = [System.Drawing.Graphics]::FromImage($dst)
      $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $srcRect = New-Object System.Drawing.Rectangle(($c * $cw + $trimX), ($r * $ch + $trimY), ($cw - $trimX * 2), ($ch - $trimY * 2))
      $dstRect = New-Object System.Drawing.Rectangle(0, 0, 144, 144)
      $g.DrawImage($bmp, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
      $g.Dispose()
      Save-Jpeg -Bitmap $dst -Path (Join-Path $OutDir $OutNames[$idx]) -Quality 88
      $dst.Dispose()
    }
  }
  $bmp.Dispose()
}

Slice-IconSheet -SrcName "09_icons_spells.png" -OutNames @(
  "icon-sakura_bolt.jpg", "icon-thunder_lance.jpg", "icon-flame_orb.jpg", "icon-frost_prism.jpg",
  "icon-star_blade.jpg",  "icon-prism_beam.jpg",    "icon-on_hit.jpg",    "icon-ultimate.jpg"
)
Slice-IconSheet -SrcName "10_icons_mods.png" -OutNames @(
  "icon-multishot.jpg", "icon-homing.jpg", "icon-split.jpg", "icon-bounce.jpg",
  "icon-rapid.jpg",     "icon-giant.jpg",  "icon-chain.jpg", "icon-wand.jpg"
)
Slice-IconSheet -SrcName "11_icons_relics.png" -OutNames @(
  "icon-relic-heal.jpg", "icon-relic-slot.jpg", "icon-relic-magnet.jpg", "icon-relic-haste.jpg",
  "icon-relic-ult.jpg",  "icon-exp-gem.jpg",    "icon-shield.jpg",       "icon-trophy.jpg"
)

# 5. Slice 14 Unique Boss Sprites (3x 2x2 grids + 1x 2x1 pair) -> tight-cropped 280x280 transparent PNGs
function Slice-BossGrid2x2 {
  param([string]$SrcName, [string[]]$OutNames)
  $p = Join-Path $RawDir $SrcName
  if (-not (Test-Path $p)) { return }
  $bmp = [System.Drawing.Bitmap]::new($p)
  $hw = [int][Math]::Floor($bmp.Width / 2)
  $hh = [int][Math]::Floor($bmp.Height / 2)
  Save-TightSpriteRegion -Src $bmp -Rx 0   -Ry 0   -Rw $hw -Rh $hh -OutSize 280 -DstPath (Join-Path $OutDir $OutNames[0])
  Save-TightSpriteRegion -Src $bmp -Rx $hw -Ry 0   -Rw $hw -Rh $hh -OutSize 280 -DstPath (Join-Path $OutDir $OutNames[1])
  Save-TightSpriteRegion -Src $bmp -Rx 0   -Ry $hh -Rw $hw -Rh $hh -OutSize 280 -DstPath (Join-Path $OutDir $OutNames[2])
  Save-TightSpriteRegion -Src $bmp -Rx $hw -Ry $hh -Rw $hw -Rh $hh -OutSize 280 -DstPath (Join-Path $OutDir $OutNames[3])
  $bmp.Dispose()
}

Slice-BossGrid2x2 -SrcName "12_bosses_grid1.png" -OutNames @("boss-slimeking.png", "boss-vampire.png", "boss-alice.png", "boss-pumpkin.png")
Slice-BossGrid2x2 -SrcName "13_bosses_grid2.png" -OutNames @("boss-golem.png", "boss-void.png", "boss-thunder.png", "boss-reaper.png")
Slice-BossGrid2x2 -SrcName "14_bosses_grid3.png" -OutNames @("boss-valkyrie.png", "boss-frostqueen.png", "boss-seraph.png", "boss-twins.png")

$pair4Path = Join-Path $RawDir "15_bosses_pair4.png"
if (Test-Path $pair4Path) {
  $p4 = [System.Drawing.Bitmap]::new($pair4Path)
  $hw = [int][Math]::Floor($p4.Width / 2)
  Save-TightSpriteRegion -Src $p4 -Rx 0   -Ry 0 -Rw $hw -Rh $p4.Height -OutSize 280 -DstPath (Join-Path $OutDir "boss-dragon.png")
  Save-TightSpriteRegion -Src $p4 -Rx $hw -Ry 0 -Rw $hw -Rh $p4.Height -OutSize 280 -DstPath (Join-Path $OutDir "boss-chronos.png")
  $p4.Dispose()
}

Write-Host "=== Processed spell-craft-academy assets/art/ ==="
$total = 0
Get-ChildItem $OutDir -File | Where-Object { $_.Extension -in @('.png', '.jpg', '.jpeg', '.webp') } | Sort-Object Name | ForEach-Object {
  $kb = [Math]::Round($_.Length / 1024, 1)
  $total += $_.Length
  Write-Host ("  {0,-20} {1,6} KB" -f $_.Name, $kb)
}
Write-Host ("Total art payload: {0} KB" -f [Math]::Round($total / 1024, 1))
