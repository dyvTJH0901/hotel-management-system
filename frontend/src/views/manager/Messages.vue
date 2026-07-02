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
              <el-radio-group v-model="form.target">
                <el-radio-button label="admin">管理员</el-radio-button>
                <el-radio-button label="employee">员工</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="选择员工" v-if="form.target === 'employee'">
              <el-select v-model="form.receiver_id" placeholder="请选择">
                <el-option v-for="e in employees" :key="e.id" :label="e.real_name + ' (' + e.department + ')'" :value="e.id" />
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

const employees = ref([])
const form = ref({ target: 'admin', receiver_id: '', title: '', content: '' })

async function load() {
  const e = await getUsers({ role: 'employee' }).catch(() => ({ data: [] }))
  employees.value = e.data || []
}

async function send() {
  let rid = form.value.receiver_id
  if (form.value.target === 'admin') {
    const admins = await getUsers({ role: 'admin' }).catch(() => ({ data: [] }))
    const a = (admins.data || [])[0]
    if (!a) return ElMessage.warning('未找到管理员账户')
    rid = a.id
  }
  if (!rid || !form.value.title || !form.value.content) {
    return ElMessage.warning('请填写完整信息')
  }
  try {
    await sendMessage({ receiver_id: rid, title: form.value.title, content: form.value.content, type: 'feedback' })
    ElMessage.success('发送成功')
    form.value = { target: 'admin', receiver_id: '', title: '', content: '' }
  } catch (e) {
    ElMessage.error(e?.message || '发送失败')
  }
}

onMounted(load)
</script>

<style scoped lang="scss">
</style>
