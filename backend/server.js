const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { execSync } = require('child_process');
const { init } = require('./config/database');

function killPort(port) {
  try {
    if (process.platform === 'win32') {
      const output = execSync(`netstat -ano | findstr :${port}`).toString();
      const lines = output.trim().split('\n').filter(Boolean);
      const pids = new Set();
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        const pid = parts[parts.length - 1];
        if (pid && !isNaN(Number(pid))) pids.add(pid);
      }
      for (const pid of pids) {
        if (String(pid) === String(process.pid)) continue;
        try {
          execSync(`taskkill /F /PID ${pid}`);
          console.log(`✅ 已结束占用端口 ${port} 的进程 (PID: ${pid})`);
        } catch (e) {}
      }
    } else {
      try { execSync(`lsof -ti:${port} | xargs kill -9 2>/dev/null || true`); } catch (e) {}
    }
  } catch (e) {
    // 没有占用进程，忽略错误
  }
}

const authRoutes = require('./routes/auth');
const attendanceRoutes = require('./routes/attendance');
const taskRoutes = require('./routes/tasks');
const messageRoutes = require('./routes/messages');
const leaveRoutes = require('./routes/leaves');
const complaintRoutes = require('./routes/complaints');
const userRoutes = require('./routes/users');
const dashboardRoutes = require('./routes/dashboard');
const friendRoutes = require('./routes/friends');
const announcementRoutes = require('./routes/announcements');

async function start() {
  await init();

  const app = express();
  const PORT = process.env.PORT || 3000;

  killPort(PORT);
  await new Promise(r => setTimeout(r, 300));

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(morgan('dev'));

  app.get('/', (req, res) => {
    res.json({ message: '酒店管理系统后端服务运行中', version: '1.0.0' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/leaves', leaveRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/friends', friendRoutes);
  app.use('/api/announcements', announcementRoutes);

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ code: 500, message: err.message || '服务器内部错误' });
  });

  function startServer(port) {
    const server = app.listen(port, () => {
      console.log(`🏨 酒店管理系统后端启动成功: http://localhost:${port}`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`❌ 端口 ${port} 已被占用`);
        if (port < 3010) {
          console.log(`🔄 正在尝试端口 ${port + 1}...`);
          startServer(port + 1);
        } else {
          console.error('❌ 无法找到可用端口，请手动关闭占用 3000 端口的进程后再试');
          process.exit(1);
        }
      } else {
        console.error(err);
        process.exit(1);
      }
    });
  }

  startServer(PORT);
}

start().catch(console.error);
