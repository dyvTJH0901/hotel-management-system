<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><list /></el-icon>
      任务管理
    </div>

    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>任务列表</span>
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
        <el-table-column label="完成状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : row.status === 'in_progress' ? 'primary' : 'info'">{{ row.status === 'completed' ? '已完成' : row.status === 'in_progress' ? '进行中' : '待处理' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="due_date" label="截止时间" />
        <el-table-column label="审核状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.status !== 'completed'" type="info">未提交</el-tag>
            <el-tag v-else-if="row.review_status === 'approved'" type="success">已通过</el-tag>
            <el-tag v-else-if="row.review_status === 'rejected'" type="danger">已驳回</el-tag>
            <el-tag v-else type="warning">待审核</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button v-if="row.status === 'completed'" link type="primary" size="small" @click="openReview(row)">审核</el-button>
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
          <el-select v-model="form.assignee_id" placeholder="请选择员工">
            <el-option v-for="e in employees" :key="e.id" :label="e.real_name + ' (' + e.department + ')'" :value="e.id" />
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

    <el-dialog v-model="reviewVisible" title="任务审核" width="700px">
      <div v-if="currentTask">
        <p><strong>任务：</strong>{{ currentTask.title }}</p>
        <p style="color:#909399;margin-bottom:12px">{{ currentTask.description }}</p>

        <p style="font-weight:600;margin-bottom:8px">员工提交的材料：</p>
        <div v-if="parsedMedia.length" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
          <div v-for="(url, idx) in parsedMedia" :key="idx" style="cursor:pointer" @click="preview(url)">
            <img v-if="isImage(url)" :src="url" style="width:150px;height:150px;object-fit:cover;border-radius:4px" />
            <video v-else :src="url" style="width:150px;height:150px;border-radius:4px" controls />
          </div>
        </div>
        <el-empty v-else description="未上传材料" style="margin-bottom:16px" />

        <el-form label-width="80px">
          <el-form-item label="审核意见">
            <el-radio-group v-model="reviewForm.status">
              <el-radio-button label="approved">通过</el-radio-button>
              <el-radio-button label="rejected">驳回</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="评价/理由">
            <el-input v-model="reviewForm.comment" type="textarea" rows="3" placeholder="请输入审核评价或驳回理由" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="reviewVisible = false">取消</el-button>
        <el-button type="primary" @click="submitReview">提交审核</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="previewVisible" title="图片预览" width="800px" align-center>
      <div style="display:flex;justify-content:center;align-items:center;min-height:300px">
        <img v-if="previewUrl && isImage(previewUrl)" :src="previewUrl" style="max-width:100%;max-height:600px;border-radius:4px" />
        <video v-else-if="previewUrl" :src="previewUrl" style="max-width:100%;max-height:600px;border-radius:4px" controls />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getAllTasks, createTask, deleteTask, reviewTask } from '@/api/task'
import { getUsers } from '@/api/user'

const tasks = ref([])
const employees = ref([])
const showDialog = ref(false)
const reviewVisible = ref(false)
const currentTask = ref(null)
const reviewForm = ref({ status: 'approved', comment: '' })
const form = ref({ title: '', description: '', assignee_id: '', priority: 'normal', due_date: '' })
const previewVisible = ref(false)
const previewUrl = ref('')

const parsedMedia = computed(() => {
  try {
    const m = currentTask.value?.media
    if (!m) return []
    if (Array.isArray(m)) return m
    return JSON.parse(m)
  } catch (e) {
    return []
  }
})

function isImage(url) {
  return /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(url) || /^data:image\//i.test(url)
}

async function load() {
  const [t, u] = await Promise.all([getAllTasks(), getUsers({ role: 'employee' }).catch(() => ({ data: [] }))])
  tasks.value = t.data
  employees.value = u.data || []
}

function openReview(row) {
  currentTask.value = row
  reviewForm.value = { status: row.review_status === 'rejected' ? 'rejected' : 'approved', comment: row.manager_review || '' }
  reviewVisible.value = true
}

function preview(url) {
  previewUrl.value = url
  previewVisible.value = true
}

async function submitReview() {
  await reviewTask(currentTask.value.id, { review_status: reviewForm.value.status, manager_review: reviewForm.value.comment })
  ElMessage.success(reviewForm.value.status === 'approved' ? '审核通过' : '已驳回')
  reviewVisible.value = false
  load()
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
