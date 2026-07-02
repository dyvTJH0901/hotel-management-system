<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><data-line /></el-icon>
      任务统计
    </div>

    <el-row :gutter="16">
      <el-col :span="6">
        <el-card>
          <div style="text-align:center">
            <div style="font-size:32px;font-weight:700;color:#409eff">{{ stats.total || 0 }}</div>
            <div style="color:#606266;margin-top:6px">总任务数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card>
          <div style="text-align:center">
            <div style="font-size:32px;font-weight:700;color:#67c23a">{{ stats.completed || 0 }}</div>
            <div style="color:#606266;margin-top:6px">已完成</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card>
          <div style="text-align:center">
            <div style="font-size:32px;font-weight:700;color:#e6a23c">{{ stats.in_progress || 0 }}</div>
            <div style="color:#606266;margin-top:6px">进行中</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card>
          <div style="text-align:center">
            <div style="font-size:32px;font-weight:700;color:#a78bfa">{{ stats.avg_progress || 0 }}%</div>
            <div style="color:#606266;margin-top:6px">平均进度</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card style="margin-top:16px">
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>全部任务</span>
          <el-button type="primary" @click="showDialog = true">+ 新建任务</el-button>
        </div>
      </template>
      <el-table :data="tasks">
        <el-table-column prop="title" label="任务名称" />
        <el-table-column prop="assignee_name" label="受派人" />
        <el-table-column prop="department" label="部门" />
        <el-table-column prop="priority" label="优先级" width="90">
          <template #default="{ row }">
            <el-tag :type="row.priority === 'high' ? 'danger' : row.priority === 'low' ? 'info' : 'warning'">{{ row.priority === 'high' ? '高' : row.priority === 'low' ? '低' : '普通' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : row.status === 'in_progress' ? 'primary' : 'info'">{{ row.status === 'completed' ? '已完成' : row.status === 'in_progress' ? '进行中' : '待处理' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="due_date" label="截止时间" />
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button link type="danger" size="small" @click="del(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="showDialog" title="新建任务" width="500px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="任务标题">
          <el-input v-model="form.title" />
        </el-form-item>
        <el-form-item label="任务描述">
          <el-input v-model="form.description" type="textarea" rows="3" />
        </el-form-item>
        <el-form-item label="受派人">
          <el-select v-model="form.assignee_id" placeholder="请选择">
            <el-option v-for="u in users" :key="u.id" :label="u.real_name + ' (' + (u.role === 'manager' ? '经理' : '员工') + '-' + u.department + ')'" :value="u.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-radio-group v-model="form.priority">
            <el-radio-button label="low">低</el-radio-button>
            <el-radio-button label="normal">普通</el-radio-button>
            <el-radio-button label="high">高</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="截止时间">
          <el-input v-model="form.due_date" placeholder="如：今日18:00" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" @click="submit">确定</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getAllTasks, createTask, deleteTask } from '@/api/task'
import { getTaskStats } from '@/api/task'
import { getUsers } from '@/api/user'

const tasks = ref([])
const users = ref([])
const stats = ref({})
const showDialog = ref(false)
const form = ref({ title: '', description: '', assignee_id: '', priority: 'normal', due_date: '' })

async function load() {
  const [t, u, s] = await Promise.all([
    getAllTasks(),
    getUsers(),
    getTaskStats(),
  ])
  tasks.value = t.data
  users.value = (u.data || []).filter(x => x.role !== 'admin')
  stats.value = s.data
}

async function submit() {
  if (!form.value.title || !form.value.assignee_id) {
    return ElMessage.warning('请填写标题与受派人')
  }
  await createTask(form.value)
  ElMessage.success('任务创建成功')
  showDialog.value = false
  form.value = { title: '', description: '', assignee_id: '', priority: 'normal', due_date: '' }
  load()
}

async function del(id) {
  await deleteTask(id)
  ElMessage.success('已删除')
  load()
}

onMounted(load)
</script>
