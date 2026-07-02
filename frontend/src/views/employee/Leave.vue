<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><calendar /></el-icon>
      请假申请
    </div>

    <el-row :gutter="16">
      <el-col :span="10">
        <el-card>
          <template #header>
            <span>提交请假申请</span>
          </template>
          <el-form :model="form" label-width="90px">
            <el-form-item label="请假类型">
              <el-radio-group v-model="form.leave_type">
                <el-radio-button label="personal">事假</el-radio-button>
                <el-radio-button label="sick">病假</el-radio-button>
                <el-radio-button label="annual">年假</el-radio-button>
                <el-radio-button label="bereavement">丧假</el-radio-button>
                <el-radio-button label="official">公假</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="开始日期">
              <el-date-picker v-model="form.start_date" type="date" placeholder="选择日期" value-format="YYYY-MM-DD" style="width:100%" />
            </el-form-item>
            <el-form-item label="结束日期">
              <el-date-picker v-model="form.end_date" type="date" placeholder="选择日期" value-format="YYYY-MM-DD" style="width:100%" />
            </el-form-item>
            <el-form-item label="请假原因">
              <el-input v-model="form.reason" type="textarea" rows="4" placeholder="请输入请假原因" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="submit">提交申请</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
      <el-col :span="14">
        <el-card>
          <template #header>
            <span>我的请假记录</span>
          </template>
          <el-table :data="leaves">
            <el-table-column prop="start_date" label="开始日期" />
            <el-table-column prop="end_date" label="结束日期" />
            <el-table-column prop="leave_type" label="类型">
              <template #default="{ row }">
                <el-tag size="small">{{ typeMap[row.leave_type] }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="reason" label="原因" show-overflow-tooltip />
            <el-table-column prop="status" label="审批状态">
              <template #default="{ row }">
                <el-tag :type="row.status === 'approved' ? 'success' : row.status === 'rejected' ? 'danger' : 'warning'">{{ row.status === 'approved' ? '已通过' : row.status === 'rejected' ? '已驳回' : '审批中' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="审批进度" width="220">
              <template #default="{ row }">
                <div style="font-size:12px;color:#606266">
                  <div style="margin-bottom:4px">
                    <el-tag size="small" :type="row.manager1_status === 'approved' ? 'success' : row.manager1_status === 'rejected' ? 'danger' : 'info'" style="margin-right:4px">一级</el-tag>
                    {{ row.manager1_name || '待审批' }}{{ row.manager1_status === 'approved' ? '（同意）' : row.manager1_status === 'rejected' ? '（驳回）' : '' }}
                  </div>
                  <div>
                    <el-tag size="small" :type="row.manager2_status === 'approved' ? 'success' : row.manager2_status === 'rejected' ? 'danger' : row.status === 'approved' ? 'success' : 'info'" style="margin-right:4px">二级</el-tag>
                    <template v-if="row.manager2_id">{{ row.manager2_name }}{{ row.manager2_status === 'approved' ? '（同意）' : '（驳回）' }}</template>
                    <template v-else-if="row.status === 'approved'">无需二级审批</template>
                    <template v-else-if="row.manager1_status === 'approved'">待审批</template>
                    <template v-else>等待一级审批</template>
                  </div>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { createLeave, getMyLeaves } from '@/api/leave'

const leaves = ref([])
const form = ref({ leave_type: 'personal', start_date: '', end_date: '', reason: '' })
const typeMap = { personal: '事假', sick: '病假', bereavement: '丧假', official: '公假', annual: '年假' }

async function load() {
  const res = await getMyLeaves()
  leaves.value = res.data
}

async function submit() {
  if (!form.value.start_date || !form.value.end_date || !form.value.reason) {
    return ElMessage.warning('请填写完整信息')
  }
  if (form.value.start_date > form.value.end_date) {
    return ElMessage.warning('开始日期不能晚于结束日期')
  }
  await createLeave(form.value)
  ElMessage.success('申请已提交')
  form.value = { leave_type: 'personal', start_date: '', end_date: '', reason: '' }
  load()
}

onMounted(load)
</script>
