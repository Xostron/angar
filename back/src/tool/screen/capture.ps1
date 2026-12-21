# Захват рабочего стола POS (Windows).
# Параметры: -file путь к кадру, -width ширина кадра (0 - без масштабирования),
#            -quality качество JPEG (%).
param(
	[string]$file,
	[int]$width = 1280,
	[int]$quality = 70
)

$ErrorActionPreference = 'Stop'

# Реальное разрешение экрана (без масштабирования DPI)
Add-Type @"
using System.Runtime.InteropServices;
public static class Dpi {
	[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
"@
[Dpi]::SetProcessDPIAware() | Out-Null

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# Весь рабочий стол (все мониторы)
$vs = [System.Windows.Forms.SystemInformation]::VirtualScreen
$src = [System.Drawing.Bitmap]::new($vs.Width, $vs.Height)
$g = [System.Drawing.Graphics]::FromImage($src)
$g.CopyFromScreen($vs.Location, [System.Drawing.Point]::Empty, $vs.Size)
$g.Dispose()

# Масштабирование до заданной ширины (пропорционально)
$img = $src
if ($width -gt 0 -and $width -lt $vs.Width) {
	$h = [int][Math]::Round($vs.Height * $width / $vs.Width)
	$img = [System.Drawing.Bitmap]::new($width, $h)
	$g2 = [System.Drawing.Graphics]::FromImage($img)
	$g2.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
	$g2.DrawImage($src, 0, 0, $width, $h)
	$g2.Dispose()
}

# Кодек JPEG и качество сжатия
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
	Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = [System.Drawing.Imaging.EncoderParameters]::new(1)
$ep.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new(
	[System.Drawing.Imaging.Encoder]::Quality,
	[int64]$quality
)

$img.Save($file, $codec, $ep)

# Размеры кадра (читает клиент)
[Console]::Out.WriteLine("$($img.Width)x$($img.Height)")

$img.Dispose()
$src.Dispose()
