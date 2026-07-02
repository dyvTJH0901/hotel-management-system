<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><chat-dot-round /></el-icon>
      消息中心
    </div>

    <el-row :gutter="16">
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>发送消息</span>
          </template>
          <el-form :model="form" label-width="80px">
            <el-form-item label="接收人">
              <el-select v-model="form.receiver_id" placeholder="请选择">
                <el-option v-for="u in users" :key="u.id" :label="u.real_name + ' (' + (u.role === 'manager' ? '经理' : '员工') + ')'" :value="u.id" />
              </el-select>
            </el-form-item>
            <el-form-item label="标题">
              <el-input v-model="form.title" />
            </el-form-item>
            <el-form-item label="内容">
              <el-input v-model="form.content" type="textarea" rows="5" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="send">发送</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { sendMessage } from '@/api/message'
import { getUsers } from '@/api/user'

const users = ref([])
const form = ref({ receiver_id: '', title: '', content: '' })

async function load() {
  const u = await getUsers()
  users.value = (u.data || []).filter(x => x.role !== 'admin')
}

async function send() {
  if (!form.value.receiver_id || !form.value.title || !form.value.content) {
    return ElMessage.warning('请填写完整信息')
  }
  await sendMessage({ ...form.value, type: 'feedback' })
  ElMessage.success('发送成功')
  form.value = { receiver_id: '', title: '', content: '' }
}

onMounted(load)
</script>

<style scoped lang="scss">
</style>
