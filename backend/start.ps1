Write-Host "正在检查端口 3000..."
$conn = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
if ($conn) {
    $pid = $conn.OwningProcess
    Write-Host "发现占用进程 PID: $pid，正在结束..."
    Stop-Process -Id $pid -Force
}
Write-Host "启动后端服务..."
node server.js
