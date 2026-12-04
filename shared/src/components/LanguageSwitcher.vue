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
  <t-dropdown trigger="click">
    <t-button theme="default" shape="square" variant="text">
      <translate-icon />
    </t-button>
    <t-dropdown-menu>
      <t-dropdown-item v-for="(lang, index) in languageList" :key="index" :value="lang.value" @click="changeLang">{{
        lang.content
      }}</t-dropdown-item></t-dropdown-menu
    >
  </t-dropdown>
</template>
<script setup lang="ts">
import { TranslateIcon } from 'tdesign-icons-vue-next';

import { languageList } from '@/locales';
import { useLocale } from '@/locales/useLocale';

const { changeLocale } = useLocale();

// TDesign 1.20 slot 用法的真实点击契约：menu 包装器把「选项对象」作为 onClick 第一参
// （dropdown-menu.mjs handleItemClick: data.onClick.call(data, data, context)），而其
// 类型声明写的是 value 本身——这里两种形态都兼容，取到值后再切换。
const changeLang = (selected: unknown) => {
  const raw =
    typeof selected === 'object' && selected !== null && 'value' in (selected as Record<string, unknown>)
      ? (selected as Record<string, unknown>).value
      : selected;
  changeLocale(String(raw));
};
</script>
