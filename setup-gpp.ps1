$ErrorActionPreference = "Stop"
$configPath = Join-Path $PSScriptRoot "server\gpp-path.json"

# 检查是否已有保存的路径
if (Test-Path $configPath) {
    $config = Get-Content $configPath -Raw | ConvertFrom-Json
    $savedPath = $config.gppPath
    if ($savedPath -and (Test-Path $savedPath)) {
        Write-Host "[OK] Found saved g++ path: $savedPath" -ForegroundColor Green
        exit 0
    }
}

# 弹出文件选择对话框
Add-Type -AssemblyName System.Windows.Forms
$dialog = New-Object System.Windows.Forms.OpenFileDialog
$dialog.Title = "Select g++.exe (C++ Compiler)"
$dialog.Filter = "Executable files (*.exe)|*.exe|All files (*.*)|*.*"
$dialog.InitialDirectory = [Environment]::GetFolderPath("ProgramFiles")

$result = $dialog.ShowDialog()

if ($result -eq [System.Windows.Forms.DialogResult]::OK) {
    $selectedPath = $dialog.FileName
    $config = @{ gppPath = $selectedPath }
    $config | ConvertTo-Json | Set-Content $configPath -Encoding UTF8
    Write-Host "[OK] g++ path saved: $selectedPath" -ForegroundColor Green
} else {
    Write-Host "[WARN] No g++ selected. C++ compile/run will not work." -ForegroundColor Yellow
    Write-Host "       You can re-run this script or manually create server\gpp-path.json" -ForegroundColor Yellow
    # 写入空配置，让服务能启动但编译会报错提示
    @{ gppPath = "" } | ConvertTo-Json | Set-Content $configPath -Encoding UTF8
}
