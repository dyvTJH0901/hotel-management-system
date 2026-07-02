<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><warning /></el-icon>
      投诉处理
    </div>
    <el-card>
      <el-table :data="complaints">
        <el-table-column prop="employee_name" label="投诉人" />
        <el-table-column prop="department" label="部门" />
        <el-table-column prop="title" label="标题" />
        <el-table-column prop="content" label="内容" show-overflow-tooltip />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === 'resolved' ? 'success' : 'warning'">{{ row.status === 'resolved' ? '已处理' : '待处理' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="提交时间" />
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <div v-if="row.status === 'pending'">
              <el-button type="primary" size="small" @click="openReply(row)">处理</el-button>
            </div>
            <div v-else style="font-size:12px;color:#606266">
              <strong>回复:</strong> {{ row.admin_reply }}
            </div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="replyDialog" title="处理投诉" width="500px">
      <p><strong>投诉标题:</strong> {{ current?.title }}</p>
      <p><strong>投诉内容:</strong> {{ current?.content }}</p>
      <el-divider />
      <el-input v-model="replyText" type="textarea" rows="4" placeholder="请输入处理回复..." />
      <template #footer>
        <el-button @click="replyDialog = false">取消</el-button>
        <el-button type="primary" @click="submitReply">确认处理</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getAllComplaints, replyComplaint } from '@/api/complaint'

const complaints = ref([])
const replyDialog = ref(false)
const replyText = ref('')
const current = ref(null)

async function load() {
  const res = await getAllComplaints()
  complaints.value = res.data
}

function openReply(row) {
  current.value = row
  replyText.value = ''
  replyDialog.value = true
}

async function submitReply() {
  if (!replyText.value) return ElMessage.warning('请输入回复内容')
  await replyComplaint(current.value.id, { reply: replyText.value })
  ElMessage.success('处理完成')
  replyDialog.value = false
  load()
}

onMounted(load)
</script>
