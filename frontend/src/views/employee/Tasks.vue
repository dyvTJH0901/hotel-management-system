<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><list /></el-icon>
      我的任务
    </div>
    <el-card>
      <el-table :data="tasks">
        <el-table-column prop="title" label="任务名称" min-width="160" />
        <el-table-column prop="description" label="描述" show-overflow-tooltip min-width="200" />
        <el-table-column prop="priority" label="优先级" width="90">
          <template #default="{ row }">
            <el-tag :type="row.priority === 'high' ? 'danger' : row.priority === 'low' ? 'info' : 'warning'">{{ row.priority === 'high' ? '高' : row.priority === 'low' ? '低' : '普通' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="due_date" label="截止时间" width="120" />
        <el-table-column label="完成状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : row.status === 'in_progress' ? 'primary' : 'info'">{{ row.status === 'completed' ? '已完成' : row.status === 'in_progress' ? '进行中' : '待处理' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="审核状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.review_status === 'approved'" type="success">已通过</el-tag>
            <el-tag v-else-if="row.review_status === 'rejected'" type="danger">已驳回</el-tag>
            <el-tag v-else-if="row.status === 'completed'" type="warning">待审核</el-tag>
            <el-tag v-else type="info">未提交</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openDetail(row)">{{ row.status === 'completed' && row.review_status !== 'rejected' ? '查看详情' : '上传完成材料' }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailVisible" :title="currentTask && currentTask.status === 'completed' && currentTask.review_status !== 'rejected' ? '任务详情' : '任务完成材料上传'" width="700px">
      <div v-if="currentTask">
        <p><strong>任务：</strong>{{ currentTask.title }}</p>
        <p style="color:#909399;margin-bottom:16px">{{ currentTask.description }}</p>

        <div v-if="currentTask.status === 'completed' && currentTask.review_status !== 'rejected'">
          <div v-if="currentTask.manager_review" style="margin-bottom:16px;padding:12px;background:#f5f7fa;border-radius:6px">
            <p style="font-weight:600;margin-bottom:4px">经理评价：</p>
            <p style="color:#606266">{{ currentTask.manager_review }}</p>
          </div>
          <div v-if="parsedMedia.length">
            <p style="font-weight:600;margin-bottom:8px">已提交的材料：</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <div v-for="(url, idx) in parsedMedia" :key="idx" style="cursor:pointer" @click="preview(url)">
                <img v-if="isImage(url)" :src="url" style="width:140px;height:140px;object-fit:cover;border-radius:4px" />
                <video v-else :src="url" style="width:140px;height:140px;border-radius:4px" controls />
              </div>
            </div>
          </div>
          <el-empty v-else description="未上传材料" />
        </div>

        <div v-else>
          <div v-if="currentTask.review_status === 'rejected' && currentTask.manager_review" style="margin-bottom:16px;padding:12px;background:#fdf2f2;border-radius:6px;border:1px solid #f56c6c">
            <p style="font-weight:600;margin-bottom:4px;color:#f56c6c">驳回理由：</p>
            <p style="color:#606266">{{ currentTask.manager_review }}</p>
          </div>
          <el-form label-width="100px">
            <el-form-item label="上传图片/视频">
              <el-upload
                v-model:file-list="fileList"
                :auto-upload="false"
                :on-change="handleFileChange"
                :on-remove="handleFileRemove"
                accept="image/*,video/*"
                multiple
                list-type="picture-card"
              >
                <el-icon><plus /></el-icon>
              </el-upload>
            </el-form-item>
          </el-form>

          <div v-if="parsedMedia.length">
            <p style="font-weight:600;margin-bottom:8px">已提交的材料：</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <div v-for="(url, idx) in parsedMedia" :key="idx" style="position:relative;cursor:pointer" @click="preview(url)">
                <img v-if="isImage(url)" :src="url" style="width:140px;height:140px;object-fit:cover;border-radius:4px" />
                <video v-else :src="url" style="width:140px;height:140px;border-radius:4px" controls />
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button v-if="!currentTask || currentTask.status !== 'completed' || currentTask.review_status === 'rejected'" type="primary" :loading="uploading" :disabled="!canComplete" @click="submitComplete">提交完成</el-button>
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
import { getMyTasks, updateProgress } from '@/api/task'

const tasks = ref([])
const detailVisible = ref(false)
const currentTask = ref(null)
const fileList = ref([])
const mediaUrls = ref([])
const previewVisible = ref(false)
const previewUrl = ref('')
const uploading = ref(false)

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

const canComplete = computed(() => {
  return !uploading.value && (mediaUrls.value.length + parsedMedia.value.length) > 0
})

function isImage(url) {
  return /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(url) || /^data:image\//i.test(url)
}

async function load() {
  const res = await getMyTasks()
  tasks.value = res.data
}

function openDetail(row) {
  currentTask.value = row
  fileList.value = []
  mediaUrls.value = []
  detailVisible.value = true
}

function handleFileChange(uploadFile) {
  const file = uploadFile.raw
  if (!file) return
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.warning('文件不能超过10MB')
    return
  }
  uploading.value = true
  const reader = new FileReader()
  reader.readAsDataURL(file)
  reader.onload = () => {
    mediaUrls.value.push(reader.result)
    uploading.value = false
  }
  reader.onerror = () => {
    ElMessage.error('文件读取失败')
    uploading.value = false
  }
}

function handleFileRemove(uploadFile) {
  const raw = uploadFile.raw
  if (!raw) {
    const idx = mediaUrls.value.findIndex(u => u === uploadFile.url)
    if (idx > -1) mediaUrls.value.splice(idx, 1)
    return
  }
  const reader = new FileReader()
  reader.readAsDataURL(raw)
  reader.onload = () => {
    const target = reader.result
    const idx = mediaUrls.value.findIndex(u => u === target)
    if (idx > -1) mediaUrls.value.splice(idx, 1)
  }
}

function preview(url) {
  previewUrl.value = url
  previewVisible.value = true
}

async function submitComplete() {
  if (uploading.value) return ElMessage.warning('文件正在读取中，请稍候')
  const allMedia = [...parsedMedia.value, ...mediaUrls.value]
  try {
    await updateProgress(currentTask.value.id, { status: 'completed', media: allMedia })
    ElMessage.success('任务已提交完成')
    detailVisible.value = false
    load()
  } catch (e) {
    ElMessage.error(e?.message || '提交失败')
  }
}

onMounted(load)
</script>
