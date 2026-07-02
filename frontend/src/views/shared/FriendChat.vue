<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><chat-dot-round /></el-icon>
      好友消息
    </div>
    <el-row :gutter="16">
      <!-- 左侧：好友列表与搜索 -->
      <el-col :span="8">
        <el-card>
          <template #header>
            <div style="display:flex;gap:8px">
              <el-input v-model="searchNo" placeholder="输入员工号添加好友" size="small">
                <template #append>
                  <el-button size="small" @click="doSearch">搜索</el-button>
                </template>
              </el-input>
            </div>
          </template>

          <!-- 搜索结果 -->
          <div v-if="searchResult" style="margin-bottom:16px">
            <el-card shadow="never" style="background:#f5faff">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
                <el-avatar :size="40" :src="searchResult.avatar">{{ searchResult.real_name?.charAt(0) }}</el-avatar>
                <div>
                  <div style="font-weight:600">{{ searchResult.real_name }} <el-tag size="small">{{ searchResult.employee_no }}</el-tag></div>
                  <div style="font-size:12px;color:#909399">{{ searchResult.department }} · {{ searchResult.position }}</div>
                </div>
              </div>
              <el-button type="primary" size="small" @click="addFriend">添加好友</el-button>
            </el-card>
          </div>

          <!-- 好友申请 -->
          <div v-if="requests.length" style="margin-bottom:16px">
            <div style="font-size:14px;font-weight:600;margin-bottom:8px">好友申请</div>
            <div v-for="req in requests" :key="req.id" style="display:flex;align-items:center;justify-content:space-between;padding:8px;background:#fffbe6;border-radius:8px;margin-bottom:8px">
              <div style="font-size:13px">
                <strong>{{ req.from_name }}</strong> ({{ req.from_employee_no }}) 申请加您为好友
              </div>
              <div style="display:flex;gap:8px">
                <el-button type="success" size="small" @click="handleReq(req.id, 'approved')">同意</el-button>
                <el-button type="danger" size="small" @click="handleReq(req.id, 'rejected')">拒绝</el-button>
              </div>
            </div>
          </div>

          <!-- 好友列表 -->
          <div style="font-size:14px;font-weight:600;margin-bottom:8px">我的好友</div>
          <div v-for="f in friends" :key="f.id" class="friend-item" :class="{ active: currentFriend?.id === f.id }" @click="selectFriend(f)">
            <el-avatar :size="36" :src="f.avatar">{{ f.real_name?.charAt(0) }}</el-avatar>
            <div style="flex:1;min-width:0">
              <div style="font-weight:500">{{ f.real_name }}</div>
              <div style="font-size:12px;color:#909399">{{ f.employee_no }}</div>
            </div>
          </div>
          <el-empty v-if="!friends.length" description="暂无好友" />
        </el-card>
      </el-col>

      <!-- 右侧：聊天窗口 -->
      <el-col :span="16">
        <el-card v-if="currentFriend" style="height:calc(100vh - 180px);display:flex;flex-direction:column">
          <template #header>
            <div style="display:flex;align-items:center;gap:10px">
              <el-avatar :size="32" :src="currentFriend.avatar">{{ currentFriend.real_name?.charAt(0) }}</el-avatar>
              <span style="font-weight:600">{{ currentFriend.real_name }}</span>
              <el-tag size="small">{{ currentFriend.employee_no }}</el-tag>
            </div>
          </template>

          <div ref="chatBox" style="flex:1;overflow-y:auto;padding:12px;background:#f8fafc;border-radius:8px;margin-bottom:12px">
            <div v-for="msg in messages" :key="msg.id" :class="['msg-row', msg.sender_id === auth.user?.id ? 'self' : 'other']">
              <!-- 撤回消息 -->
              <div v-if="msg.is_deleted" class="msg-recalled">
                {{ msg.content }}
              </div>
              <!-- 正常消息 -->
              <div v-else class="msg-bubble" @click.stop="toggleActions(msg.id)">
                <!-- 引用预览 -->
                <div v-if="msg.quote_content" class="quote-preview-in-bubble">
                  <div class="quote-sender">{{ msg.quote_sender_name }}</div>
                  <div class="quote-text">{{ msg.quote_content }}</div>
                </div>
                <div style="font-size:12px;color:#909399;margin-bottom:4px">{{ msg.sender_id === auth.user?.id ? '我' : msg.sender_name }}</div>
                <div>{{ msg.content }}</div>
                <!-- 操作栏 -->
                <div v-if="activeMsgId === msg.id" class="msg-actions" @click.stop>
                  <el-tooltip content="引用" placement="top" :show-after="300">
                    <span class="msg-action-btn" @click.stop="startQuote(msg)">❝</span>
                  </el-tooltip>
                  <el-tooltip v-if="msg.sender_id === auth.user?.id" content="撤回" placement="top" :show-after="300">
                    <span class="msg-action-btn msg-action-recall" @click.stop="confirmRecall(msg)">✕</span>
                  </el-tooltip>
                </div>
              </div>
            </div>
            <el-empty v-if="!messages.length" description="暂无消息，打个招呼吧" />
          </div>

          <!-- 引用预览条 -->
          <div v-if="quoteMessage" class="quote-bar">
            <div class="quote-bar-content">
              <div class="quote-bar-sender">{{ quoteMessage.sender_id === auth.user?.id ? '我' : quoteMessage.sender_name }}</div>
              <div class="quote-bar-text">{{ quoteMessage.content }}</div>
            </div>
            <span class="quote-bar-close" @click="cancelQuote">✕</span>
          </div>

          <div style="display:flex;gap:8px;align-items:center">
            <el-popover placement="top-start" :width="340" trigger="click" v-model:visible="emojiVisible">
              <template #reference>
                <el-button class="emoji-btn" circle>😊</el-button>
              </template>
              <div class="emoji-panel">
                <span
                  v-for="emoji in emojiList"
                  :key="emoji"
                  class="emoji-item"
                  @click="insertEmoji(emoji)"
                >{{ emoji }}</span>
              </div>
            </el-popover>
            <el-input v-model="inputMsg" placeholder="输入消息..." @keyup.enter="sendMsg">
              <template #append>
                <el-button type="primary" @click="sendMsg">发送</el-button>
              </template>
            </el-input>
          </div>
        </el-card>
        <el-card v-else style="height:calc(100vh - 180px);display:flex;align-items:center;justify-content:center">
          <el-empty description="请选择一位好友开始聊天" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { searchUser, sendFriendRequest, getFriendRequests, handleFriendRequest, getMyFriends, getChatHistory, sendChatMessage, recallChatMessage } from '@/api/friend'

const auth = useAuthStore()
const route = useRoute()
const searchNo = ref('')
const searchResult = ref(null)
const friends = ref([])
const requests = ref([])
const currentFriend = ref(null)
const messages = ref([])
const inputMsg = ref('')
const chatBox = ref()
const emojiVisible = ref(false)
const activeMsgId = ref(null)
const quoteMessage = ref(null)
const emojiList = [
  '😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇',
  '🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚',
  '😋','😛','😝','😜','🤪','🤨','🧐','🤓','😎','🥸',
  '🤩','🥳','😏','😒','😞','😔','😟','😕','🙁','☹️',
  '😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡',
  '🤬','🤯','😳','🥵','🥶','😱','😨','😰','😥','😓',
  '🤗','🤔','🤭','🤫','🤥','😶','😐','😑','😬','🙄',
  '😯','😦','😧','😮','😲','🥱','😴','🤤','😪','😵',
  '👍','👎','👌','✌️','🤞','🤟','🤘','🤙','👈','👉',
  '👆','👇','✋','🤚','🖐️','🖖','👋','🤝','🙏','💪',
  '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔',
  '💖','💗','💓','💞','💕','💟','❣️','💝','💘','💌',
  '🎉','🎊','🎁','🎈','🎂','🍰','🌹','🌸','🌺','🌻',
  '☀️','🌙','⭐','✨','🔥','💧','🌈','☁️','⚡','❄️'
]

function insertEmoji(emoji) {
  inputMsg.value += emoji
  emojiVisible.value = false
}

async function loadFriends() {
  const [f, r] = await Promise.all([getMyFriends(), getFriendRequests()])
  friends.value = f.data
  requests.value = r.data
  const fid = Number(route.query.friend_id)
  if (fid) {
    const target = friends.value.find(x => x.id === fid)
    if (target) selectFriend(target)
  }
}

async function doSearch() {
  if (!searchNo.value) return
  try {
    const res = await searchUser(searchNo.value)
    searchResult.value = res.data
  } catch (e) {
    searchResult.value = null
    ElMessage.error(e.response?.data?.message || '搜索失败')
  }
}

async function addFriend() {
  if (!searchResult.value) return
  await sendFriendRequest({ to_id: searchResult.value.id })
  ElMessage.success('好友申请已发送')
  searchResult.value = null
  searchNo.value = ''
}

async function handleReq(id, status) {
  await handleFriendRequest(id, { status })
  ElMessage.success(status === 'approved' ? '已同意' : '已拒绝')
  loadFriends()
}

async function selectFriend(f) {
  currentFriend.value = f
  const res = await getChatHistory(f.id)
  messages.value = res.data
  await nextTick()
  if (chatBox.value) chatBox.value.scrollTop = chatBox.value.scrollHeight
}

function startQuote(msg) {
  quoteMessage.value = msg
  activeMsgId.value = null
}

function cancelQuote() {
  quoteMessage.value = null
}

function toggleActions(id) {
  activeMsgId.value = activeMsgId.value === id ? null : id
}

function closeActions() {
  activeMsgId.value = null
}

async function sendMsg() {
  if (!inputMsg.value.trim() || !currentFriend.value) return
  const payload = { receiver_id: currentFriend.value.id, content: inputMsg.value.trim() }
  if (quoteMessage.value) {
    payload.quote_message_id = quoteMessage.value.id
  }
  const res = await sendChatMessage(payload)
  messages.value.push(res.data)
  inputMsg.value = ''
  quoteMessage.value = null
  await nextTick()
  if (chatBox.value) chatBox.value.scrollTop = chatBox.value.scrollHeight
}

async function confirmRecall(msg) {
  activeMsgId.value = null
  try {
    await ElMessageBox.confirm('确定要撤回这条消息吗？', '撤回消息', { type: 'warning', confirmButtonText: '撤回', cancelButtonText: '取消' })
    await recallChatMessage(msg.id)
    msg.is_deleted = 1
    msg.content = '你撤回了一条消息'
    ElMessage.success('已撤回')
  } catch (e) {
    if (e !== 'cancel' && e?.response?.data?.message) {
      ElMessage.error(e.response.data.message)
    }
  }
}

onMounted(() => {
  loadFriends()
  document.addEventListener('click', closeActions)
})

onUnmounted(() => {
  document.removeEventListener('click', closeActions)
})
</script>

<style scoped lang="scss">
.friend-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}
.friend-item:hover,
.friend-item.active {
  background: #ecf5ff;
}
.msg-row {
  display: flex;
  margin-bottom: 12px;
}
.msg-row.self {
  justify-content: flex-end;
}
.msg-row.other {
  justify-content: flex-start;
}
.msg-bubble {
  max-width: 60%;
  padding: 10px 14px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  word-break: break-all;
  position: relative;
}
.msg-row.self .msg-bubble {
  background: #67c23a;
  color: #fff;
}
.msg-row.self .msg-bubble div:first-child:not(.quote-preview-in-bubble) {
  color: rgba(255, 255, 255, 0.85);
}
.msg-recalled {
  font-size: 12px;
  color: #909399;
  background: rgba(0, 0, 0, 0.03);
  padding: 4px 12px;
  border-radius: 8px;
  text-align: center;
}
/* 悬浮操作栏 */
.msg-actions {
  position: absolute;
  top: -8px;
  display: flex;
  gap: 4px;
  z-index: 10;
}
.msg-row.self .msg-actions {
  left: -60px;
}
.msg-row.other .msg-actions {
  right: -60px;
}
.msg-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  font-size: 13px;
  color: #606266;
  transition: all 0.2s;
}
.msg-action-btn:hover {
  background: #ecf5ff;
  color: #409eff;
}
.msg-action-recall:hover {
  background: #fef0f0;
  color: #f56c6c;
}
/* 气泡内引用预览 */
.quote-preview-in-bubble {
  background: rgba(0, 0, 0, 0.06);
  border-left: 3px solid #409eff;
  padding: 6px 10px;
  border-radius: 4px;
  margin-bottom: 6px;
  font-size: 12px;
}
.msg-row.self .quote-preview-in-bubble {
  background: rgba(255, 255, 255, 0.2);
  border-left-color: #fff;
}
.quote-sender {
  font-weight: 600;
  color: #409eff;
  margin-bottom: 2px;
}
.msg-row.self .quote-sender {
  color: #fff;
}
.quote-text {
  color: #606266;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 300px;
}
.msg-row.self .quote-text {
  color: rgba(255, 255, 255, 0.85);
}
/* 底部引用预览条 */
.quote-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  margin-bottom: 8px;
  background: #f5f7fa;
  border-left: 3px solid #409eff;
  border-radius: 4px;
}
.quote-bar-content {
  flex: 1;
  min-width: 0;
}
.quote-bar-sender {
  font-size: 12px;
  font-weight: 600;
  color: #409eff;
}
.quote-bar-text {
  font-size: 12px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.quote-bar-close {
  cursor: pointer;
  color: #909399;
  font-size: 14px;
  margin-left: 8px;
  padding: 2px 4px;
}
.quote-bar-close:hover {
  color: #f56c6c;
}
.emoji-btn {
  font-size: 18px;
  padding: 0;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
}
.emoji-panel {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 4px;
  max-height: 240px;
  overflow-y: auto;
}
.emoji-item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  font-size: 20px;
  cursor: pointer;
  border-radius: 4px;
  transition: background 0.2s;
  user-select: none;
}
.emoji-item:hover {
  background: #ecf5ff;
}
</style>
