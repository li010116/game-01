<#
  Optimizes raw Codex-generated artwork in raw-art/ into lightweight Bilibili Toy assets under assets/art/.
  Zero external dependencies (Windows System.Drawing).
  Includes automatic alpha tight-crop for transparent sprites + density tight-crop for square icon grids!
#>
param([switch]$IconsOnly)
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;

public static class BgRemover {
    public static void RemoveEdgeWhite(byte[] buf, int w, int h, int stride) {
        Func<int, int, bool> isBg = (x, y) => {
            int i = y * stride + x * 4;
            byte b = buf[i], g = buf[i + 1], r = buf[i + 2], a = buf[i + 3];
            if (a < 20) return true;
            int min = Math.Min(r, Math.Min(g, b));
            int max = Math.Max(r, Math.Max(g, b));
            return min >= 232 && (max - min) <= 22;
        };

        if (!isBg(0, 0) && !isBg(w - 1, 0)) return;

        bool[] visited = new bool[w * h];
        Queue<int> q = new Queue<int>();
        for (int x = 0; x < w; x++) {
            if (isBg(x, 0)) { visited[x] = true; q.Enqueue(x); }
            int bot = (h - 1) * w + x;
            if (isBg(x, h - 1) && !visited[bot]) { visited[bot] = true; q.Enqueue(bot); }
        }
        for (int y = 0; y < h; y++) {
            int left = y * w;
            if (isBg(0, y) && !visited[left]) { visited[left] = true; q.Enqueue(left); }
            int right = y * w + (w - 1);
            if (isBg(w - 1, y) && !visited[right]) { visited[right] = true; q.Enqueue(right); }
        }

        int[] dx = { -1, 1, 0, 0 };
        int[] dy = { 0, 0, -1, 1 };
        while (q.Count > 0) {
            int cur = q.Dequeue();
            int cx = cur % w, cy = cur / w;
            int idx = cy * stride + cx * 4;
            buf[idx + 3] = 0;
            for (int d = 0; d < 4; d++) {
                int nx = cx + dx[d], ny = cy + dy[d];
                if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                    int n = ny * w + nx;
                    if (!visited[n] && isBg(nx, ny)) {
                        visited[n] = true;
                        q.Enqueue(n);
                    }
                }
            }
        }

        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                if (visited[y * w + x]) continue;
                bool touchesBg = visited[y * w + x - 1] || visited[y * w + x + 1] || visited[(y - 1) * w + x] || visited[(y + 1) * w + x];
                if (!touchesBg) continue;
                int idx = y * stride + x * 4;
                byte b = buf[idx], g = buf[idx + 1], r = buf[idx + 2];
                int min = Math.Min(r, Math.Min(g, b));
                if (min >= 200) {
                    int newA = Math.Max(0, Math.Min(255, (255 - min) * 4));
                    buf[idx + 3] = (byte)Math.Min(buf[idx + 3], newA);
                }
            }
        }
    }
}
"@

function Remove-EdgeWhiteBitmap {
  param([System.Drawing.Bitmap]$Raw)
  $w = $Raw.Width; $h = $Raw.Height
  $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.DrawImage($Raw, 0, 0, $w, $h)
  $g.Dispose()
  $rect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
  $data = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadWrite, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $bytes = New-Object byte[] ($data.Stride * $h)
  [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)
  [BgRemover]::RemoveEdgeWhite($bytes, $w, $h, $data.Stride)
  [System.Runtime.InteropServices.Marshal]::Copy($bytes, 0, $data.Scan0, $bytes.Length)
  $bmp.UnlockBits($data)
  return $bmp
}

$Root = Split-Path -Parent $PSScriptRoot
$RawDir = Join-Path $Root "raw-art"
$OutDir = Join-Path $Root "assets\art"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$JpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" } | Select-Object -First 1

function Save-Jpeg {
  param([System.Drawing.Bitmap]$Bitmap, [string]$Path, [long]$Quality = 82)
  $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, $Quality)
  $Bitmap.Save($Path, $JpegCodec, $ep)
  $ep.Dispose()
}

function Resize-Img {
  param([string]$SrcPath, [int]$MaxDim, [bool]$KeepAlpha = $true, [bool]$TightCrop = $false)
  $rawSrc = [System.Drawing.Bitmap]::new($SrcPath)
  $src = if ($KeepAlpha) { Remove-EdgeWhiteBitmap $rawSrc } else { $rawSrc }
  if ($KeepAlpha) { $rawSrc.Dispose() }
  $sx = 0; $sy = 0; $sw = $src.Width; $sh = $src.Height

  if ($TightCrop -and $KeepAlpha) {
    $minX = $src.Width; $minY = $src.Height; $maxX = 0; $maxY = 0
    for ($y = 0; $y -lt $src.Height; $y += 2) {
      for ($x = 0; $x -lt $src.Width; $x += 2) {
        if ($src.GetPixel($x, $y).A -gt 18) {
          if ($x -lt $minX) { $minX = $x }
          if ($x -gt $maxX) { $maxX = $x }
          if ($y -lt $minY) { $minY = $y }
          if ($y -gt $maxY) { $maxY = $y }
        }
      }
    }
    if ($maxX -gt $minX -and $maxY -gt $minY) {
      $sx = [Math]::Max(0, $minX - 10)
      $sy = [Math]::Max(0, $minY - 10)
      $sw = [Math]::Min($src.Width - $sx, ($maxX - $minX) + 20)
      $sh = [Math]::Min($src.Height - $sy, ($maxY - $minY) + 20)
    }
  }

  $scale = [Math]::Min(1.0, $MaxDim / [Math]::Max($sw, $sh))
  $dw = [Math]::Max(1, [int][Math]::Round($sw * $scale))
  $dh = [Math]::Max(1, [int][Math]::Round($sh * $scale))
  $fmt = if ($KeepAlpha) { [System.Drawing.Imaging.PixelFormat]::Format32bppArgb } else { [System.Drawing.Imaging.PixelFormat]::Format24bppRgb }
  $dst = New-Object System.Drawing.Bitmap($dw, $dh, $fmt)
  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear($(if ($KeepAlpha) { [System.Drawing.Color]::Transparent } else { [System.Drawing.Color]::Black }))
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $dw, $dh)), (New-Object System.Drawing.Rectangle($sx, $sy, $sw, $sh)), [System.Drawing.GraphicsUnit]::Pixel)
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
  $pad = [int][Math]::Round($OutSize * 0.04)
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

function Slice-2x2Sprites {
  param([string]$RawName, [string[]]$Names, [int]$OutSize)
  $p = Join-Path $RawDir $RawName
  if (-not (Test-Path $p)) { Write-Host "Missing $RawName"; return }
  $bmp = [System.Drawing.Bitmap]::new($p)
  $hw = [int][Math]::Floor($bmp.Width / 2)
  $hh = [int][Math]::Floor($bmp.Height / 2)
  $coords = @(@(0,0), @($hw,0), @(0,$hh), @($hw,$hh))
  for ($i = 0; $i -lt 4; $i++) {
    if ($i -ge $Names.Length -or -not $Names[$i]) { continue }
    $dst = Join-Path $OutDir "$($Names[$i]).png"
    Save-TightSpriteRegion -Src $bmp -Rx $coords[$i][0] -Ry $coords[$i][1] -Rw $hw -Rh $hh -OutSize $OutSize -DstPath $dst
  }
  $bmp.Dispose()
}

function Slice-IconGrid {
  param([string]$RawName, [int]$Cols, [int]$Rows, [string[]]$Names, [int]$OutSize = 160)
  $p = Join-Path $RawDir $RawName
  if (-not (Test-Path $p)) { Write-Host "Missing $RawName"; return }
  $bmp = [System.Drawing.Bitmap]::new($p)
  $cw = $bmp.Width / $Cols
  $ch = $bmp.Height / $Rows
  $idx = 0
  for ($r = 0; $r -lt $Rows; $r++) {
    for ($c = 0; $c -lt $Cols; $c++) {
      if ($idx -ge $Names.Length -or -not $Names[$idx]) { $idx++; continue }
      $rx = [int][Math]::Round($c * $cw)
      $ry = [int][Math]::Round($r * $ch)
      $rw = [Math]::Min($bmp.Width - $rx, [int][Math]::Round($cw))
      $rh = [Math]::Min($bmp.Height - $ry, [int][Math]::Round($ch))

      # Sample deep navy background from 4 corners of cell
      $c1 = $bmp.GetPixel($rx + 4, $ry + 4)
      $c2 = $bmp.GetPixel($rx + $rw - 5, $ry + 4)
      $c3 = $bmp.GetPixel($rx + 4, $ry + $rh - 5)
      $c4 = $bmp.GetPixel($rx + $rw - 5, $ry + $rh - 5)
      $bgR = [int][Math]::Round(($c1.R + $c2.R + $c3.R + $c4.R) / 4.0)
      $bgG = [int][Math]::Round(($c1.G + $c2.G + $c3.G + $c4.G) / 4.0)
      $bgB = [int][Math]::Round(($c1.B + $c2.B + $c3.B + $c4.B) / 4.0)

      # Tight-crop luminous icon subject using row/column density (ignores 1px background stars & nebula dust)
      $rowHits = New-Object int[] $rh
      $colHits = New-Object int[] $rw
      for ($ly = 6; $ly -lt ($rh - 6); $ly += 2) {
        for ($lx = 6; $lx -lt ($rw - 6); $lx += 2) {
          $px = $bmp.GetPixel($rx + $lx, $ry + $ly)
          $diff = [Math]::Abs($px.R - $bgR) + [Math]::Abs($px.G - $bgG) + [Math]::Abs($px.B - $bgB)
          if ($diff -gt 82) {
            $rowHits[$ly]++
            $colHits[$lx]++
          }
        }
      }

      $minLX = $rw; $maxLX = 0; $minLY = $rh; $maxLY = 0
      for ($lx = 6; $lx -lt ($rw - 6); $lx += 2) {
        if ($colHits[$lx] -ge 3) {
          if ($lx -lt $minLX) { $minLX = $lx }
          if ($lx -gt $maxLX) { $maxLX = $lx }
        }
      }
      for ($ly = 6; $ly -lt ($rh - 6); $ly += 2) {
        if ($rowHits[$ly] -ge 3) {
          if ($ly -lt $minLY) { $minLY = $ly }
          if ($ly -gt $maxLY) { $maxLY = $ly }
        }
      }

      if ($maxLX -le $minLX + 24 -or $maxLY -le $minLY + 24) {
        $srcX = $rx; $srcY = $ry; $srcW = $rw; $srcH = $rh
      } else {
        $bw = $maxLX - $minLX
        $bh = $maxLY - $minLY
        $padPx = [int][Math]::Round([Math]::Max($bw, $bh) * 0.11)
        $srcX = [Math]::Max($rx, $rx + $minLX - $padPx)
        $srcY = [Math]::Max($ry, $ry + $minLY - $padPx)
        $srcW = [Math]::Min($rx + $rw - $srcX, $bw + $padPx * 2)
        $srcH = [Math]::Min($ry + $rh - $srcY, $bh + $padPx * 2)
      }

      $dst = New-Object System.Drawing.Bitmap($OutSize, $OutSize, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
      $g = [System.Drawing.Graphics]::FromImage($dst)
      $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.Clear([System.Drawing.Color]::FromArgb($bgR, $bgG, $bgB))

      $margin = [int][Math]::Round($OutSize * 0.06)
      $avail = $OutSize - $margin * 2
      $scale = [Math]::Min($avail / $srcW, $avail / $srcH)
      $dw = [Math]::Max(1, [int][Math]::Round($srcW * $scale))
      $dh = [Math]::Max(1, [int][Math]::Round($srcH * $scale))
      $dx = [int][Math]::Floor(($OutSize - $dw) / 2)
      $dy = [int][Math]::Floor(($OutSize - $dh) / 2)

      $g.DrawImage($bmp, (New-Object System.Drawing.Rectangle($dx, $dy, $dw, $dh)), (New-Object System.Drawing.Rectangle($srcX, $srcY, $srcW, $srcH)), [System.Drawing.GraphicsUnit]::Pixel)
      $g.Dispose()
      Save-Jpeg -Bitmap $dst -Path (Join-Path $OutDir "$($Names[$idx]).jpg") -Quality 86
      $dst.Dispose()
      $idx++
    }
  }
  $bmp.Dispose()
}

# 1. Protagonist 2 Skins + 2 Scenes + 3 Standalone Finale Bosses
$singles = @(
  @{ Src = "01_whale_standing.png";  Dst = "whale-standing.png";  Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "02_whale_chibi.png";     Dst = "whale-chibi.png";     Max = 280;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "03_whale_cutin.png";     Dst = "whale-cutin.jpg";     Max = 920;  Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "04_pajama_standing.png"; Dst = "pajama-standing.png"; Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "05_pajama_chibi.png";    Dst = "pajama-chibi.png";    Max = 280;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "06_pajama_cutin.png";    Dst = "pajama-cutin.jpg";    Max = 920;  Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "skin_liang_standing.png";  Dst = "liang-standing.png";  Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_liang_chibi.png";     Dst = "liang-chibi.png";     Max = 280;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_liang_cutin.png";     Dst = "liang-cutin.jpg";     Max = 920;  Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "skin_cyber_standing.png";  Dst = "cyber-standing.png";  Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_cyber_chibi.png";     Dst = "cyber-chibi.png";     Max = 280;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_cyber_cutin.png";     Dst = "cyber-cutin.jpg";     Max = 920;  Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "skin_spring_standing.png"; Dst = "spring-standing.png"; Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_spring_chibi.png";    Dst = "spring-chibi.png";    Max = 280;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_spring_cutin.png";    Dst = "spring-cutin.jpg";    Max = 920;  Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "skin_ascend_standing.png";   Dst = "ascend-standing.png";   Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_ascend_chibi.png";      Dst = "ascend-chibi.png";      Max = 280; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_ascend_cutin.png";      Dst = "ascend-cutin.jpg";      Max = 920; Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "skin_rheostat_standing.png"; Dst = "rheostat-standing.png"; Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_rheostat_chibi.png";    Dst = "rheostat-chibi.png";    Max = 280; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_rheostat_cutin.png";    Dst = "rheostat-cutin.jpg";    Max = 920; Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "skin_fortune_standing.png";  Dst = "fortune-standing.png";  Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_fortune_chibi.png";     Dst = "fortune-chibi.png";     Max = 280; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_fortune_cutin.png";     Dst = "fortune-cutin.jpg";     Max = 920; Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "skin_ptx_standing.png";      Dst = "ptx-standing.png";      Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_ptx_chibi.png";         Dst = "ptx-chibi.png";         Max = 280; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_ptx_cutin.png";         Dst = "ptx-cutin.jpg";         Max = 920; Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "skin_quant_standing.png";    Dst = "quant-standing.png";    Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_quant_chibi.png";       Dst = "quant-chibi.png";       Max = 280; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_quant_cutin.png";       Dst = "quant-cutin.jpg";       Max = 920; Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "skin_busy_standing.png";     Dst = "busy-standing.png";     Max = 1024; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_busy_chibi.png";        Dst = "busy-chibi.png";        Max = 280; Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "skin_busy_cutin.png";        Dst = "busy-cutin.jpg";        Max = 920; Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "07_bg_title.png";        Dst = "bg-title.jpg";        Max = 1440; Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "08_bg_arena.png";        Dst = "bg-arena.jpg";        Max = 1120; Alpha = $false; Jpg = $true;  Crop = $false },
  @{ Src = "09_boss_gpt.png";        Dst = "boss-gpt.png";        Max = 720;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "10_boss_gemini.png";     Dst = "boss-gemini.png";     Max = 720;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "11_boss_claude.png";     Dst = "boss-claude.png";     Max = 720;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "21_boss_nvidia.png";     Dst = "boss-nvidia.png";     Max = 720;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "22_enemy_cuda.png";      Dst = "enemy-cuda.png";      Max = 360;  Alpha = $true;  Jpg = $false; Crop = $true },
  @{ Src = "23_enemy_vram.png";      Dst = "enemy-vram.png";      Max = 360;  Alpha = $true;  Jpg = $false; Crop = $true }
)

if (-not $IconsOnly) {
foreach ($j in $singles) {
  $sp = Join-Path $RawDir $j.Src
  if (-not (Test-Path $sp)) { Write-Host "Missing $($j.Src)"; continue }
  $out = Resize-Img -SrcPath $sp -MaxDim $j.Max -KeepAlpha $j.Alpha -TightCrop $j.Crop
  $dp = Join-Path $OutDir $j.Dst
  if ($j.Jpg) { Save-Jpeg -Bitmap $out -Path $dp -Quality 82 }
  else { $out.Save($dp, [System.Drawing.Imaging.ImageFormat]::Png) }
  $out.Dispose()
}

# 2. 12 LLM Anime Bosses (3 x 2x2 grids -> 600px transparent PNGs)
Slice-2x2Sprites -RawName "12_bosses_cn1.png"  -Names @("boss-doubao", "boss-kimi", "boss-qwen", "boss-ernie") -OutSize 600
Slice-2x2Sprites -RawName "13_bosses_cn2.png"  -Names @("boss-glm", "boss-hunyuan", "boss-spark", "boss-hailuo") -OutSize 600
Slice-2x2Sprites -RawName "14_bosses_intl.png" -Names @("boss-llama", "boss-mistral", "boss-grok", "boss-cursor") -OutSize 600

# 3. 12 Cyber-Meme Mobs (3 x 2x2 grids -> 360px transparent PNGs)
Slice-2x2Sprites -RawName "15_enemies_grid1.png" -Names @("enemy-hallucination", "enemy-tokenbat", "enemy-ratelimit", "enemy-busy") -OutSize 360
Slice-2x2Sprites -RawName "16_enemies_grid2.png" -Names @("enemy-oom", "enemy-crawler", "enemy-worm", "enemy-cache") -OutSize 360
Slice-2x2Sprites -RawName "17_enemies_grid3.png" -Names @("enemy-paywall", "enemy-censor", "enemy-quant", "enemy-gradient") -OutSize 360
}

# 4. 24 Custom RPG/Sci-Fi Icons (3 grids -> 160px tight-centered JPGs)
Slice-IconGrid -RawName "18_icons_cores.png" -Cols 3 -Rows 2 -Names @(
  "icon-whale_tide", "icon-moe_lance", "icon-gpu_overheat",
  "icon-kv_frost", "icon-context_blade", "icon-r1_beam"
) -OutSize 160

Slice-IconGrid -RawName "19_icons_mods.png" -Cols 3 -Rows 3 -Names @(
  "icon-batch_multi", "icon-rag_homing", "icon-distill_split",
  "icon-loop_bounce", "icon-fp8_rapid", "icon-param_giant",
  "icon-agent_chain", "icon-cot_trigger", "icon-crit_mcp"
) -OutSize 160

Slice-IconGrid -RawName "20_icons_relics.png" -Cols 3 -Rows 3 -Names @(
  "icon-relic-heal", "icon-relic-slot", "icon-relic-magnet",
  "icon-relic-haste", "icon-relic-ult", "icon-shield",
  "icon-wand", "icon-ultimate", "icon-trophy"
) -OutSize 160

$files = Get-ChildItem $OutDir -File
$totalKB = [Math]::Round(($files | Measure-Object Length -Sum).Sum / 1024, 1)
Write-Host "Processed $($files.Count) art assets into assets/art/ (Total: $totalKB KB)"
