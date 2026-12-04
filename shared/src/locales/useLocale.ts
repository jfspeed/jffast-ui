/*
 * Copyright 2024-2026 jffast
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type { GlobalConfigProvider } from 'tdesign-vue-next';
import { computed } from 'vue';

import type { SupportedLocale } from '@/locales/index';
import { i18n, localeConfigKey, supportedLocales } from '@/locales/index';
import { useNotificationStore } from '@/store/modules/notification';

export function useLocale() {
  const locale = computed({
    get: () => i18n.global.locale.value,
    set: (val: string) => {
      i18n.global.locale.value = val;
    },
  });

  const changeLocale = (lang: string) => {
    const validLang = supportedLocales.includes(lang as SupportedLocale) ? (lang as SupportedLocale) : 'zh_CN';
    locale.value = validLang;
    // VueUse 14 的 useLocalStorage 写入经 pre-flush watchPausable 异步落盘，实测在本装配
    // 路径下从不触发（真实点击后标题即时切换、2 秒内零次 setItem，刷新后回退 zh_CN——
    // 见 flow 证据 dev-r2s3）；初始语言读取只认 localStorage（getInitialLocale），
    // 因此这里显式同步写同一键，保证刷新持久化语义成立。
    localStorage.setItem(localeConfigKey, validLang);
    // 刷新持久化的翻译数据
    useNotificationStore().refreshMsgData();
  };

  const getComponentsLocale = computed(() => {
    // vue-i18n 11 起 getLocaleMessage() 的返回类型去掉了索引签名
    // （RemoveIndexSignature<...>），不能再直接点任意键。componentsLocale 是本仓
    // 自定义塞进消息树的 TDesign 组件语言包（见 locales/index.ts），这里显式
    // 声明它的形状再取值。
    const message = i18n.global.getLocaleMessage(locale.value) as unknown as {
      componentsLocale?: GlobalConfigProvider;
    };
    return message.componentsLocale as GlobalConfigProvider;
  });

  return {
    changeLocale,
    getComponentsLocale,
    locale,
  };
}
