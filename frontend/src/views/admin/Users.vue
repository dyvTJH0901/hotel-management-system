<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><user-filled /></el-icon>
      账户管理
    </div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>用户列表</span>
          <el-button type="primary" @click="openAdd">+ 新增用户</el-button>
        </div>
      </template>
      <el-table :data="users">
        <el-table-column prop="employee_no" label="员工号" />
        <el-table-column prop="username" label="用户名" />
        <el-table-column prop="real_name" label="姓名" />
        <el-table-column prop="role" label="角色">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : row.role === 'manager' ? 'warning' : 'primary'">{{ row.role === 'admin' ? '管理员' : row.role === 'manager' ? '经理' : '员工' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="department" label="部门" />
        <el-table-column prop="position" label="职位" />
        <el-table-column prop="phone" label="手机号" />
        <el-table-column label="状态" width="180">
          <template #default="{ row }">
            <div style="display:flex;align-items:center;gap:6px">
              <el-tag :type="row.status === 1 ? 'success' : 'danger'">{{ row.status === 1 ? '正常' : '异常' }}</el-tag>
              <el-text v-if="row.status !== 1" type="danger" size="small" truncated style="max-width:80px">{{ row.status_reason }}</el-text>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="editRow(row)">编辑</el-button>
            <el-button link type="warning" size="small" @click="resetPwd(row.id)">重置密码</el-button>
            <el-button link :type="row.status === 1 ? 'danger' : 'success'" size="small" @click="openStatus(row)">{{ row.status === 1 ? '标记异常' : '恢复' }}</el-button>
            <el-button link type="danger" size="small" @click="del(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑用户' : '新增用户'" width="500px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="用户名">
          <el-input v-model="form.username" :disabled="isEdit" />
        </el-form-item>
        <el-form-item label="员工号">
          <el-input v-model="form.employee_no" />
        </el-form-item>
        <el-form-item label="真实姓名">
          <el-input v-model="form.real_name" />
        </el-form-item>
        <el-form-item label="角色">
          <el-radio-group v-model="form.role">
            <el-radio-button label="employee">员工</el-radio-button>
            <el-radio-button label="manager">经理</el-radio-button>
            <el-radio-button label="admin">管理员</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="部门">
          <el-input v-model="form.department" />
        </el-form-item>
        <el-form-item label="职位">
          <el-input v-model="form.position" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submit">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="statusDialog" title="账户状态" width="400px">
      <el-form label-width="90px">
        <el-form-item label="状态">
          <el-radio-group v-model="statusForm.status">
            <el-radio-button :label="1">正常</el-radio-button>
            <el-radio-button :label="0">异常</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="statusForm.status === 0" label="异常原因">
          <el-input v-model="statusForm.status_reason" type="textarea" rows="2" placeholder="请输入异常原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="statusDialog = false">取消</el-button>
        <el-button type="primary" @click="submitStatus">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUsers, createUser, updateUser, resetUserPassword, deleteUser } from '@/api/user'

const users = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const form = ref({ username: '', employee_no: '', real_name: '', role: 'employee', department: '', position: '', phone: '', email: '' })
const statusDialog = ref(false)
const statusForm = ref({ id: null, status: 1, status_reason: '' })

async function load() {
  try {
    const res = await getUsers()
    users.value = res.data
  } catch (e) {
    console.error('加载失败', e)
  }
}

function openAdd() {
  isEdit.value = false
  form.value = { username: '', employee_no: '', real_name: '', role: 'employee', department: '', position: '', phone: '', email: '' }
  dialogVisible.value = true
}

function editRow(row) {
  isEdit.value = true
  form.value = { ...row }
  dialogVisible.value = true
}

function openStatus(row) {
  statusForm.value = { id: row.id, status: row.status === 1 ? 0 : 1, status_reason: row.status_reason || '' }
  statusDialog.value = true
}

async function submit() {
  if (!form.value.username || !form.value.real_name || !form.value.role) {
    return ElMessage.warning('请填写必填项')
  }
  if (isEdit.value) {
    await updateUser(form.value.id, form.value)
    ElMessage.success('更新成功')
  } else {
    await createUser(form.value)
    ElMessage.success('创建成功，默认密码 123456')
  }
  dialogVisible.value = false
  load()
}

async function submitStatus() {
  await updateUser(statusForm.value.id, { status: statusForm.value.status, status_reason: statusForm.value.status_reason })
  ElMessage.success('状态已更新')
  statusDialog.value = false
  load()
}

async function resetPwd(id) {
  await ElMessageBox.confirm('确定重置该用户密码为 123456？', '提示')
  await resetUserPassword(id)
  ElMessage.success('密码已重置')
}

async function del(id) {
  await ElMessageBox.confirm('确定删除该用户？此操作不可撤销', '警告', { type: 'warning' })
  await deleteUser(id)
  ElMessage.success('已删除')
  load()
}

onMounted(load)
</script>
