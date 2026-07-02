@echo off
chcp 65001 > nul
echo 正在检查端口 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000"') do (
    echo 发现占用进程 PID: %%a，正在结束...
    taskkill /F /PID %%a > nul 2>&1
)
echo 启动后端服务...
node server.js
pause
