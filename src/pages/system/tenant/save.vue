<!--
Copyright 2024-2026 jffast

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
-->

<template>
  <t-dialog v-model:visible="visible" :header="titleMap[mode]" :width="620" destroy-on-close @closed="emit('closed')">
    <t-form ref="dialogForm" :data="form" :rules="rules" label-width="110px" :disabled="mode === 'show'">
      <t-form-item :label="t('pages.system.tenant.tenantName')" name="tenantName">
        <t-input v-model="form.tenantName" :placeholder="t('pages.system.tenant.placeholder.tenantName')" clearable />
      </t-form-item>
      <t-form-item :label="t('pages.system.tenant.tenantCode')" name="tenantCode">
        <t-input
          v-model="form.tenantCode"
          :placeholder="t('pages.system.tenant.placeholder.tenantCode')"
          :disabled="form.tenantCode === 'default'"
          clearable
        />
      </t-form-item>
      <t-form-item :label="t('pages.system.tenant.contactName')" name="contactName">
        <t-input v-model="form.contactName" :placeholder="t('pages.system.tenant.placeholder.contactName')" clearable />
      </t-form-item>
      <t-form-item :label="t('pages.system.tenant.contactPhone')" name="contactPhone">
        <t-input
          v-model="form.contactPhone"
          :placeholder="t('pages.system.tenant.placeholder.contactPhone')"
          clearable
        />
      </t-form-item>
      <t-form-item :label="t('pages.system.tenant.contactEmail')" name="contactEmail">
        <t-input
          v-model="form.contactEmail"
          :placeholder="t('pages.system.tenant.placeholder.contactEmail')"
          clearable
        />
      </t-form-item>
      <t-form-item :label="t('pages.system.tenant.status')" name="status">
        <t-switch
          v-model="form.status"
          :custom-value="[1, 0]"
          :label="[t('pages.system.tenant.statusMap.enabled'), t('pages.system.tenant.statusMap.disabled')]"
          :disabled="form.tenantCode === 'default'"
        />
      </t-form-item>
      <t-form-item :label="t('pages.system.tenant.expireTime')" name="expireTime">
        <t-input v-model="form.expireTime" :placeholder="t('pages.system.tenant.expireTimePlaceholder')" clearable />
      </t-form-item>
      <t-form-item :label="t('common.remark')" name="remark">
        <t-textarea v-model="form.remark" :autosize="{ minRows: 2 }" />
      </t-form-item>
      <div v-if="form.tenantCode === 'default'" class="default-tenant-tip">
        {{ t('pages.system.tenant.defaultTenantTip') }}
      </div>
    </t-form>
    <template #footer>
      <t-button variant="outline" @click="visible = false">{{ t('common.dialogCancel') }}</t-button>
      <t-button
        v-if="mode !== 'show'"
        theme="primary"
        :loading="isSaving"
        :disabled="form.tenantCode === 'default'"
        @click="onSubmit"
        >{{ t('common.dialogSave') }}</t-button
      >
    </template>
  </t-dialog>
</template>
<script lang="ts" setup>
import type { FormRule } from 'tdesign-vue-next';
import { MessagePlugin } from 'tdesign-vue-next';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import tenantApi from '@/api/tenant';
import { useForm } from '@/hooks/useForm';

const emit = defineEmits(['success', 'closed']);

const { t } = useI18n();

const titleMap = computed<Record<string, string>>(() => ({
  add: t('common.add'),
  edit: t('common.edit'),
  show: t('common.view'),
}));

const rules = computed<Record<string, FormRule[]>>(() => ({
  tenantName: [{ required: true, message: t('pages.system.tenant.placeholder.tenantName'), trigger: 'blur' }],
  tenantCode: [{ required: true, message: t('pages.system.tenant.placeholder.tenantCode'), trigger: 'blur' }],
}));

const {
  visible,
  mode,
  isSaving,
  formRef: dialogForm,
  form,
  open,
  setData,
  submit: formSubmit,
} = useForm({
  defaultForm: {
    id: '',
    tenantName: '',
    tenantCode: '',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    status: 1,
    expireTime: '',
    remark: '',
  },
});

const onSubmit = async () => {
  const res = await formSubmit(tenantApi);
  if (res && res.code === 200) {
    MessagePlugin.success(mode.value === 'add' ? t('common.addSuccess') : t('common.updateSuccess'));
    visible.value = false;
    emit('success', form, mode.value);
  }
};

defineExpose({ open, setData });
</script>
<style scoped lang="less">
.default-tenant-tip {
  margin-left: 110px;
  color: var(--td-warning-color);
  font-size: 12px;
}
</style>
