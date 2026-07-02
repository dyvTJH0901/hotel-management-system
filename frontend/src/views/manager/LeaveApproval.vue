<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><checked /></el-icon>
      请假审批
    </div>
    <el-card>
      <el-table :data="leaves">
        <el-table-column prop="employee_name" label="申请人" />
        <el-table-column prop="department" label="部门" />
        <el-table-column prop="start_date" label="开始日期" />
        <el-table-column prop="end_date" label="结束日期" />
        <el-table-column prop="leave_type" label="类型">
          <template #default="{ row }">
            <el-tag size="small">{{ typeMap[row.leave_type] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="原因" show-overflow-tooltip />
        <el-table-column label="一级审批" width="140">
          <template #default="{ row }">
            <el-tag size="small" :type="row.manager1_status === 'approved' ? 'success' : row.manager1_status === 'rejected' ? 'danger' : 'info'">
              {{ row.manager1_name || '—' }} {{ row.manager1_status === 'approved' ? '(同意)' : row.manager1_status === 'rejected' ? '(驳回)' : '(待审批)' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="二级审批" width="160">
          <template #default="{ row }">
            <template v-if="row.manager2_id">
              <el-tag size="small" :type="row.manager2_status === 'approved' ? 'success' : 'danger'">
                {{ row.manager2_name }} {{ row.manager2_status === 'approved' ? '(同意)' : '(驳回)' }}
              </el-tag>
            </template>
            <template v-else-if="row.status === 'rejected'">
              <el-tag size="small" type="danger">已驳回</el-tag>
            </template>
            <template v-else-if="row.status === 'approved'">
              <el-tag size="small" type="success">无需二级审批</el-tag>
            </template>
            <template v-else-if="row.manager1_status === 'approved'">
              <el-tag size="small" type="info">待审批</el-tag>
            </template>
            <template v-else>
              <el-tag size="small" type="info">等待一级审批</el-tag>
            </template>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === 'approved' ? 'success' : row.status === 'rejected' ? 'danger' : 'warning'">{{ row.status === 'approved' ? '已通过' : row.status === 'rejected' ? '已驳回' : '待审批' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <div v-if="canApprove(row)">
              <el-button type="success" size="small" @click="approve(row.id, 'approved')">同意</el-button>
              <el-button type="danger" size="small" @click="openReject(row.id)">驳回</el-button>
            </div>
            <span v-else-if="row.status !== 'pending'">—</span>
            <span v-else-if="row.manager1_id === auth.user?.id || row.manager2_id === auth.user?.id" style="color:#909399;font-size:12px">已审批</span>
            <span v-else style="color:#909399;font-size:12px">无权审批</span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="rejectDialog" title="驳回原因" width="400px">
      <el-input v-model="rejectReason" type="textarea" rows="3" placeholder="请输入驳回原因..." />
      <template #footer>
        <el-button @click="rejectDialog = false">取消</el-button>
        <el-button type="danger" @click="confirmReject">确认驳回</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { getAllLeaves, approveLeave } from '@/api/leave'

const leaves = ref([])
const rejectDialog = ref(false)
const rejectReason = ref('')
const currentId = ref(null)
const auth = useAuthStore()
const typeMap = { personal: '事假', sick: '病假', bereavement: '丧假', official: '公假', annual: '年假' }

async function load() {
  const res = await getAllLeaves()
  leaves.value = res.data
}

function canApprove(row) {
  if (row.status !== 'pending') return false
  // 作为 manager1：一级审批人空缺且有权限
  if (!row.manager1_id) {
    if (auth.user?.role === 'manager' && row.employee_role === 'employee') return true
    if (auth.user?.role === 'admin' && row.employee_role === 'manager') return true
    if (auth.user?.role === 'admin' && row.employee_role === 'employee') return true
    return false
  }
  // 作为 manager2：一级已同意且二级空缺，且当前用户不是一级审批人
  if (row.manager1_status === 'approved' && !row.manager2_id && row.manager1_id !== auth.user?.id) {
    return true
  }
  return false
}

async function approve(id, status) {
  await approveLeave(id, { status, reply: '同意' })
  ElMessage.success('审批完成')
  load()
}

function openReject(id) {
  currentId.value = id
  rejectReason.value = ''
  rejectDialog.value = true
}

async function confirmReject() {
  await approveLeave(currentId.value, { status: 'rejected', reply: rejectReason.value || '驳回' })
  ElMessage.success('已驳回')
  rejectDialog.value = false
  load()
}

let timer
onMounted(() => {
  load()
  // 每 5 秒自动刷新，确保两个经理审批状态实时同步
  timer = setInterval(load, 5000)
})
onUnmounted(() => { if (timer) clearInterval(timer) })
</script>
