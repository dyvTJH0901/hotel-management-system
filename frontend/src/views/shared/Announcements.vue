<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><bell /></el-icon>
      公告管理
    </div>

    <el-card v-if="canPublish" style="max-width:800px;margin-bottom:16px">
      <template #header>
        <span>发布公告</span>
      </template>
      <el-form :model="form" label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="form.title" placeholder="请输入公告标题" />
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="form.content" type="textarea" rows="6" placeholder="请输入公告内容" />
        </el-form-item>
        <el-form-item label="重要公告">
          <el-switch v-model="form.is_important" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="publish">发布</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card>
      <template #header>
        <span>历史公告</span>
      </template>
      <el-table :data="list" size="small">
        <el-table-column prop="title" label="标题" min-width="200" />
        <el-table-column prop="publisher_name" label="发布人" width="120" />
        <el-table-column label="重要" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.is_important" type="danger">重要</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="发布时间" width="160" />
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailVisible" title="公告详情" width="600px">
      <h3 style="margin-bottom:8px">{{ current?.title }}</h3>
      <p style="color:#909399;font-size:13px;margin-bottom:16px">
        发布人：{{ current?.publisher_name }} | {{ current?.created_at }}
      </p>
      <div style="white-space:pre-wrap;line-height:1.8;color:#303133">{{ current?.content }}</div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { getAnnouncements, createAnnouncement } from '@/api/announcement'

const auth = useAuthStore()
const canPublish = computed(() => auth.user?.role === 'admin' || auth.user?.role === 'manager')

const list = ref([])
const form = ref({ title: '', content: '', is_important: false })
const detailVisible = ref(false)
const current = ref(null)

async function load() {
  const res = await getAnnouncements()
  list.value = res.data
}

async function publish() {
  if (!form.value.title || !form.value.content) {
    ElMessage.warning('标题和内容必填')
    return
  }
  await createAnnouncement({
    title: form.value.title,
    content: form.value.content,
    is_important: form.value.is_important ? 1 : 0,
  })
  ElMessage.success('公告发布成功')
  reset()
  load()
}

function reset() {
  form.value = { title: '', content: '', is_important: false }
}

function openDetail(row) {
  current.value = row
  detailVisible.value = true
}

onMounted(load)
</script>
