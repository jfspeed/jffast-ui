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
  <div class="system-tenant-page">
    <t-card class="search-card">
      <t-form :data="searchForm" layout="inline" @submit="handleSearch" @reset="resetSearch">
        <t-form-item :label="t('pages.system.tenant.tenantName')" name="tenantName">
          <t-input
            v-model="searchForm.tenantName"
            :placeholder="t('pages.system.tenant.placeholder.tenantName')"
            clearable
          />
        </t-form-item>
        <t-form-item :label="t('pages.system.tenant.tenantCode')" name="tenantCode">
          <t-input
            v-model="searchForm.tenantCode"
            :placeholder="t('pages.system.tenant.placeholder.tenantCode')"
            clearable
          />
        </t-form-item>
        <t-form-item :label="t('pages.system.tenant.status')" name="status">
          <t-select v-model="searchForm.status" clearable :options="statusOptions" />
        </t-form-item>
        <t-form-item>
          <t-button theme="default" type="reset">{{ t('common.reset') }}</t-button>
          <t-button theme="primary" type="submit">{{ t('common.query') }}</t-button>
          <t-button v-permission="'system:tenant:add'" theme="success" @click="add">{{
            t('pages.system.tenant.add')
          }}</t-button>
        </t-form-item>
      </t-form>
    </t-card>

    <t-card>
      <t-table :loading="loading" :data="pageParams.list" :columns="columns" row-key="id" />

      <div class="pagination-container">
        <t-pagination
          :current="pageParams.pageNum"
          :page-size="pageParams.pageSize"
          :total="pageParams.total"
          :page-size-options="[10, 20, 50, 100]"
          show-jumper
          @current-change="handlePageChange"
          @page-size-change="handleSizeChange"
        />
      </div>
    </t-card>

    <save-dialog v-if="dialog.save" ref="saveRef" @success="handleSaveSuccess" @closed="dialog.save = false" />
  </div>
</template>
<script lang="ts" setup>
import type { PrimaryTableCol } from 'tdesign-vue-next';
import { DialogPlugin, Tag } from 'tdesign-vue-next';
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';

import tenantApi from '@/api/tenant';
import { useTable } from '@/hooks/useTable';
import { hasPermission } from '@/utils/permission';

import saveDialog from './save.vue';

defineOptions({
  name: 'SystemTenantManage',
});

const { t } = useI18n();

const statusOptions = computed(() => [
  { label: t('pages.system.tenant.statusMap.enabled'), value: 1 },
  { label: t('pages.system.tenant.statusMap.disabled'), value: 0 },
]);

const statusLabelMap = computed<Record<number, string>>(() => ({
  1: t('pages.system.tenant.statusMap.enabled'),
  0: t('pages.system.tenant.statusMap.disabled'),
}));

const columns = computed<PrimaryTableCol[]>(() => [
  { colKey: 'tenantName', title: t('pages.system.tenant.tenantName'), width: 160 },
  { colKey: 'tenantCode', title: t('pages.system.tenant.tenantCode'), width: 150 },
  { colKey: 'contactName', title: t('pages.system.tenant.contactName'), width: 120 },
  { colKey: 'contactPhone', title: t('pages.system.tenant.contactPhone'), width: 140 },
  { colKey: 'contactEmail', title: t('pages.system.tenant.contactEmail'), ellipsis: true },
  {
    colKey: 'status',
    title: t('pages.system.tenant.status'),
    width: 90,
    align: 'center',
    cell: (h, { row }) => {
      const enabled = row.status === 1;
      const label = statusLabelMap.value[row.status] ?? '';
      return h(Tag, { theme: enabled ? 'success' : 'default', variant: 'light' }, label);
    },
  },
  { colKey: 'expireTime', title: t('pages.system.tenant.expireTime'), width: 170 },
  { colKey: 'createTime', title: t('common.createTime'), width: 160 },
  { colKey: 'remark', title: t('common.remark'), ellipsis: true },
  {
    colKey: 'op',
    title: t('common.operation'),
    width: 140,
    align: 'center',
    fixed: 'right',
    cell: (h, { row }) => {
      if (row.tenantCode === 'default') {
        return h('span', { style: 'color:var(--td-text-color-placeholder)' }, '-');
      }
      const btns = [];
      if (hasPermission('system:tenant:update')) {
        btns.push(h('a', { onClick: () => edit(row) }, t('common.edit')));
      }
      if (hasPermission('system:tenant:delete')) {
        btns.push(
          h(
            'a',
            {
              style: 'color:var(--td-error-color)',
              onClick: () => {
                const confirmDia = DialogPlugin.confirm({
                  header: t('common.tips'),
                  body: t('common.confirmDelete'),
                  onConfirm: () => {
                    confirmDia.destroy();
                    handleDelete(row);
                  },
                });
              },
            },
            t('common.delete'),
          ),
        );
      }
      return h('div', { style: 'display:flex;gap:8px;justify-content:center;' }, btns);
    },
  },
]);

const {
  loading,
  searchForm,
  dialog,
  saveRef,
  pageParams,
  handleSearch,
  resetSearch,
  handleDelete,
  handleSaveSuccess,
  add,
  edit,
  handlePageChange,
  handleSizeChange,
  fetchData,
} = useTable(tenantApi, {
  defaultSearch: { tenantName: '', tenantCode: '', status: null },
});

onMounted(() => {
  fetchData();
});
</script>
<style scoped lang="less">
.system-tenant-page {
  .search-card {
    margin-bottom: 16px;
  }

  .pagination-container {
    margin-top: 16px;
    display: flex;
    justify-content: flex-end;
  }
}
</style>
