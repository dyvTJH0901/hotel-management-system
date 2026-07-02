<template>
  <el-card class="theme-card">
    <template #header>
      <div class="card-header">
        <el-icon size="18"><Brush /></el-icon>
        <span>个性化设置</span>
      </div>
    </template>

    <div class="section">
      <div class="section-title">主题风格</div>
      <div class="preset-grid">
        <div
          v-for="preset in presets"
          :key="preset.label"
          class="preset-item"
          :class="{ active: localValue === preset.value }"
          :style="{ background: preset.value }"
          @click="selectPreset(preset.value)"
        >
          <div class="preset-overlay">
            <el-icon v-if="localValue === preset.value" size="16"><Check /></el-icon>
            <span>{{ preset.label }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">自定义背景</div>
      <div class="custom-row">
        <el-color-picker v-model="localValue" show-alpha />
        <el-input v-model="localValue" placeholder="支持颜色值或 CSS 渐变代码" class="custom-input" />
      </div>
    </div>

    <div class="section">
      <div class="section-title">实时预览</div>
      <div class="preview-box" :style="previewStyle">
        <div class="preview-inner">
          <el-icon size="28"><Monitor /></el-icon>
          <span class="preview-text">页面预览效果</span>
        </div>
      </div>
    </div>

    <div class="save-row">
      <el-button type="primary" @click="emitSave">
        <el-icon style="margin-right: 4px"><Check /></el-icon>保存设置
      </el-button>
    </div>
  </el-card>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: '#f0f5ff'
  }
})

const emit = defineEmits(['update:modelValue', 'save'])

const presets = [
  { label: '天空蓝', value: '#f0f5ff' },
  { label: '薄荷绿', value: '#f0f9f4' },
  { label: '暖杏色', value: '#fff5f0' },
  { label: '雾紫', value: '#f5f0ff' },
  { label: '淡雅灰', value: '#f5f7fa' },
  { label: '晨曦粉', value: '#fff0f5' },
  { label: '深海蓝', value: 'linear-gradient(135deg, #1a2a6c, #b21f1f, #fdbb2d)' },
  { label: '极光紫', value: 'linear-gradient(135deg, #667eea, #764ba2)' },
]

const localValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const previewStyle = computed(() => ({
  background: localValue.value || '#f0f5ff',
}))

function selectPreset(val) {
  localValue.value = val
}

function emitSave() {
  emit('save')
}
</script>

<style scoped lang="scss">
.theme-card {
  margin-top: 16px;
}
.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 16px;
}
.section {
  margin-bottom: 20px;
  &:last-child {
    margin-bottom: 0;
  }
}
.section-title {
  font-size: 13px;
  font-weight: 600;
  color: #606266;
  margin-bottom: 10px;
  letter-spacing: 0.5px;
}
.preset-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.preset-item {
  height: 52px;
  border-radius: 8px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  border: 2px solid transparent;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
  }
  &.active {
    border-color: #409eff;
    box-shadow: 0 0 0 3px rgba(64, 158, 255, 0.15);
  }
}
.preset-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: 12px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.5);
  text-shadow: 0 1px 2px rgba(255, 255, 255, 0.7);
  transition: background 0.2s;
}
.preset-item:hover .preset-overlay {
  background: rgba(255, 255, 255, 0.15);
}
.custom-row {
  display: flex;
  align-items: center;
}
.custom-input {
  margin-left: 12px;
  flex: 1;
}
.preview-box {
  border-radius: 8px;
  height: 110px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: background 0.35s ease;
}
.preview-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: rgba(0, 0, 0, 0.35);
  font-size: 13px;
  .el-icon {
    color: rgba(0, 0, 0, 0.25);
  }
}
.save-row {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}
</style>
