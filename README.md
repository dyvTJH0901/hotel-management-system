# 酒店管理系统 (Hotel Management System)

一个基于 Vue 3 + Express + SQLite 构建的全栈酒店管理系统，支持员工端、经理端、管理员端三角色协作，涵盖考勤打卡、任务管理、消息沟通、请假审批、投诉处理等核心业务流程。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3 + Vite + Pinia + Vue Router + Element Plus + ECharts + Axios |
| 后端 | Node.js + Express + better-sqlite3 + JWT + bcryptjs |

## 项目结构

```
├── backend/          # 后端服务
│   ├── config/       # 数据库配置
│   ├── controllers/  # 业务控制器
│   ├── middleware/   # 认证中间件
│   ├── routes/       # API 路由
│   └── server.js     # 入口
├── frontend/         # 前端应用
│   ├── src/
│   │   ├── api/      # 接口封装
│   │   ├── components/
│   │   ├── layouts/  # 主布局
│   │   ├── router/   # 路由配置
│   │   ├── stores/   # Pinia 状态
│   │   └── views/    # 页面组件
│   └── index.html
└── README.md
```

## 快速启动

### 1. 启动后端

```bash
cd backend
npm install
node server.js
```

后端服务将运行在 `http://localhost:3000`

### 2. 启动前端

```bash
cd frontend
npm install
npm run dev
```

前端将运行在 `http://localhost:5173`，并自动代理 API 请求到后端。

## 默认登录账户

| 角色   | 用户名      | 密码   |
|--------|-------------|--------|
| 管理员 | admin       | 123456 |
| 经理   | manager01   | 123456 |
| 员工   | employee01  | 123456 |

> 首次启动后端时，系统会自动创建默认账户及演示数据（考勤记录、任务、消息、请假、投诉）。

## 功能说明

### 员工端
- **工作台**: 今日打卡状态、待办任务、未读消息、已批假期概览
- **每日打卡**: 早班（06:00-10:00）、中班（11:00-14:00）、晚班（17:00-21:00）三时段打卡
- **我的任务**: 查看分配的任务，实时更新完成进度
- **联系经理**: 接收经理消息，向经理发送反馈
- **请假申请**: 提交事假/年假/病假申请
- **投诉反馈**: 向管理员提交投诉
- **我的页面**: 编辑个人信息、修改密码

### 经理端
- **工作台**: 部门员工数、待审批请假、任务完成统计
- **每日打卡**: 经理个人三时段打卡
- **任务管理**: 发布任务给员工，查看完成度，删除任务
- **消息中心**: 接收员工反馈、向管理员/员工发送消息
- **员工考勤**: 查看部门员工考勤记录，按日期筛选
- **请假审批**: 批复员工请假申请（同意/驳回+回复）
- **我的页面**: 编辑个人信息、修改密码

### 管理员端
- **工作台**: 全员数据概览、打卡率趋势图、各部门任务完成度饼图
- **全员考勤**: 查看所有员工和经理的考勤记录，按角色/日期筛选
- **任务统计**: 总任务数、已完成/进行中数量、平均进度，支持新建/删除任务
- **消息中心**: 与经理/员工双向沟通
- **投诉处理**: 查看并回复员工投诉
- **账户管理**: 增删改查用户，重置密码，启用/禁用账户
- **我的页面**: 编辑个人信息、修改密码

## 设计特色

- **登录页**: 左右分栏布局，左侧毛玻璃效果登录卡片，右侧 Unsplash 高质量酒店主题图
- **主题配色**: 白色为主，淡蓝色为辅，整体清新专业
- **数据可视化**: ECharts 饼图、柱状图、折线图直观展示业务数据
- **交互体验**: 卡片悬浮动效、表格行悬停高亮、进度条实时更新
- **实时通知**: 顶部导航栏铃铛图标，轮询显示未读消息数量

## API 接口概览

| 模块     | 主要接口                                 |
|----------|------------------------------------------|
| 认证     | POST /api/auth/login, GET /api/auth/me   |
| 考勤     | POST /api/attendance/checkin             |
| 任务     | GET /api/tasks/my, POST /api/tasks       |
| 消息     | GET /api/messages/inbox, POST /api/messages |
| 请假     | POST /api/leaves, PUT /api/leaves/:id/approve |
| 投诉     | GET /api/complaints/all, PUT /api/complaints/:id/reply |
| 用户     | GET /api/users, POST /api/users          |
| 仪表盘   | GET /api/dashboard/stats                 |

## 数据库表

- `users`: 用户账户信息
- `attendance`: 每日考勤记录（早/中/晚）
- `tasks`: 任务及完成进度
- `messages`: 消息/反馈
- `leaves`: 请假申请
- `complaints`: 投诉记录

## 开发环境

- Node.js >= 18
- npm >= 9

## 许可证

MIT License
