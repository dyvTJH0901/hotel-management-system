<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><chat-dot-round /></el-icon>
      消息中心
    </div>

    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>收件箱 <el-tag v-if="inbox.length" size="small" type="info">{{ inbox.length }} 条</el-tag></span>
          <el-popconfirm v-if="inbox.length" title="确定清空全部消息吗？此操作不可恢复。" confirm-button-text="清空" cancel-button-text="取消" @confirm="doClearAll">
            <template #reference>
              <el-button type="danger" size="small" plain>全部清除</el-button>
            </template>
          </el-popconfirm>
        </div>
      </template>

      <el-empty v-if="!inbox.length" description="暂无消息" />
      <div v-else class="msg-list">
        <div v-for="msg in inbox" :key="msg.id" class="msg-item" :class="{ unread: !msg.is_read }" @click="viewMsg(msg)">
          <div class="msg-top">
            <span class="msg-title">{{ msg.title }}</span>
            <div style="display:flex;align-items:center;gap:6px">
              <el-tag v-if="!msg.is_read" type="danger" size="small">未读</el-tag>
              <el-popconfirm title="确定删除这条消息吗？" confirm-button-text="删除" cancel-button-text="取消" :teleported="false" @confirm="doDelete(msg.id)">
                <template #reference>
                  <span class="delete-btn" @click.stop title="删除">✕</span>
                </template>
              </el-popconfirm>
            </div>
          </div>
          <div class="msg-from">来自: {{ msg.sender_name }} · {{ msg.created_at }}</div>
          <div class="msg-preview">{{ msg.content }}</div>
        </div>
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" title="消息详情" width="500px">
      <p><strong>标题:</strong> {{ currentMsg?.title }}</p>
      <p><strong>来自:</strong> {{ currentMsg?.sender_name }}</p>
      <p><strong>时间:</strong> {{ currentMsg?.created_at }}</p>
      <p style="margin-top:12px"><strong>内容:</strong></p>
      <p>{{ currentMsg?.content }}</p>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'
import { getInbox, readMessage, deleteMessage, clearInbox } from '@/api/message'

const inbox = ref([])
const dialogVisible = ref(false)
const currentMsg = ref(null)
const route = useRoute()
const router = useRouter()

const pathConfig = computed(() => {
  const p = route.path
  if (p.startsWith('/admin-')) return { chat: '/admin-friends', feedback: '/complaints' }
  if (p.startsWith('/manager-')) return { chat: '/manager-friends', feedback: '/complaints' }
  return { chat: '/friends', feedback: '/complaint' }
})

async function load() {
  const res = await getInbox()
  inbox.value = res.data
}

async function viewMsg(msg) {
  if (!msg.is_read) {
    await readMessage(msg.id)
    load()
  }
  if (msg.type === 'chat') {
    router.push({ path: pathConfig.value.chat, query: { friend_id: msg.sender_id } })
    return
  }
  if (msg.type === 'feedback') {
    router.push(pathConfig.value.feedback)
    return
  }
  currentMsg.value = msg
  dialogVisible.value = true
}

async function doDelete(id) {
  await deleteMessage(id)
  inbox.value = inbox.value.filter(m => m.id !== id)
  ElMessage.success('已删除')
}

async function doClearAll() {
  await clearInbox()
  inbox.value = []
  ElMessage.success('已清空收件箱')
}

onMounted(load)
</script>

<style scoped lang="scss">
.msg-list { display: flex; flex-direction: column; gap: 10px; }
.msg-item {
  padding: 12px 14px; border-radius: 8px; background: #f5faff; cursor: pointer;
  border: 1px solid #e6f2ff; transition: all .2s; position: relative;
}
.msg-item:hover { background: #e6f2ff; }
.msg-item.unread { border-left: 4px solid #f56c6c; }
.msg-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.msg-title { font-weight: 600; color: #303133; }
.msg-from { font-size: 12px; color: #909399; margin-bottom: 4px; }
.msg-preview { font-size: 13px; color: #606266; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delete-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; border-radius: 50%; font-size: 12px;
  color: #909399; cursor: pointer; transition: all .2s;
}
.delete-btn:hover { background: #fef0f0; color: #f56c6c; }
</style>
