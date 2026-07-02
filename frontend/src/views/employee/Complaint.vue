<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><warning /></el-icon>
      投诉反馈
    </div>

    <el-row :gutter="16">
      <el-col :span="10">
        <el-card>
          <template #header>
            <span>提交投诉</span>
          </template>
          <el-form :model="form" label-width="80px">
            <el-form-item label="投诉标题">
              <el-input v-model="form.title" placeholder="简洁描述问题" />
            </el-form-item>
            <el-form-item label="详细内容">
              <el-input v-model="form.content" type="textarea" rows="6" placeholder="请详细描述您遇到的问题..." />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="submit">提交投诉</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
      <el-col :span="14">
        <el-card>
          <template #header>
            <span>我的投诉记录</span>
          </template>
          <el-timeline v-if="complaints.length">
            <el-timeline-item v-for="c in complaints" :key="c.id" :type="c.status === 'resolved' ? 'success' : 'warning'">
              <div class="complaint-card">
                <div class="c-header">
                  <span class="c-title">{{ c.title }}</span>
                  <el-tag :type="c.status === 'resolved' ? 'success' : 'warning'" size="small">{{ c.status === 'resolved' ? '已处理' : '待处理' }}</el-tag>
                </div>
                <div class="c-content">{{ c.content }}</div>
                <div class="c-time">提交时间: {{ c.created_at }}</div>
                <div v-if="c.admin_reply" class="c-reply">
                  <strong>管理员回复:</strong> {{ c.admin_reply }}
                </div>
              </div>
            </el-timeline-item>
          </el-timeline>
          <el-empty v-else description="暂无投诉记录" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { createComplaint, getMyComplaints } from '@/api/complaint'

const complaints = ref([])
const form = ref({ title: '', content: '' })

async function load() {
  try {
    const res = await getMyComplaints()
    complaints.value = Array.isArray(res?.data) ? res.data : []
  } catch (e) {
    complaints.value = []
  }
}

async function submit() {
  if (!form.value.title || !form.value.content) {
    return ElMessage.warning('请填写完整信息')
  }
  await createComplaint(form.value)
  ElMessage.success('投诉已提交')
  form.value = { title: '', content: '' }
  load()
}

onMounted(load)
</script>

<style scoped lang="scss">
.complaint-card { background: #f5faff; padding: 12px 14px; border-radius: 8px; }
.c-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.c-title { font-weight: 600; color: #303133; }
.c-content { color: #606266; font-size: 14px; line-height: 1.6; margin-bottom: 8px; }
.c-time { font-size: 12px; color: #909399; margin-bottom: 8px; }
.c-reply { font-size: 13px; color: #409eff; background: #ecf5ff; padding: 8px 10px; border-radius: 6px; }
</style>
