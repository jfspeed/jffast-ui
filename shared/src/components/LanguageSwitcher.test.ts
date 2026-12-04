import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, nextTick } from 'vue';

import { i18n, languageList, localeConfigKey } from '@/locales';

import LanguageSwitcher from './LanguageSwitcher.vue';

vi.mock('@/store/modules/notification', () => ({
  useNotificationStore: () => ({ refreshMsgData: vi.fn() }),
}));

const TButton = defineComponent({
  setup(_, { slots }) {
    return () => h('button', slots.default?.());
  },
});

const TDropdown = defineComponent({
  setup(_, { slots }) {
    return () => h('div', [slots.default?.(), slots.content?.()]);
  },
});

const TDropdownMenu = defineComponent({
  setup(_, { slots }) {
    return () => h('div', slots.default?.());
  },
});

const TDropdownItemObject = defineComponent({
  props: { value: { type: [String, Number], required: true } },
  emits: ['click'],
  setup(props, { emit, slots }) {
    // 真实 TDesign slot 用法契约（dropdown-menu.mjs handleItemClick）：
    // menu 包装器把「选项对象」作为 onClick 第一参回调。
    return () =>
      h('button', { onClick: () => emit('click', { content: props.value, value: props.value }) }, slots.default?.());
  },
});

const TDropdownItemPlain = defineComponent({
  props: { value: { type: [String, Number], required: true } },
  emits: ['click'],
  setup(props, { emit, slots }) {
    // TDesign 类型声明口径：onClick 第一参就是 value 本身。
    return () => h('button', { onClick: () => emit('click', props.value) }, slots.default?.());
  },
});

describe('language switcher', () => {
  let app: ReturnType<typeof createApp> | undefined;
  let container: HTMLDivElement;

  beforeEach(() => {
    localStorage.clear();
    i18n.global.locale.value = 'zh_CN';
    container = document.createElement('div');
    document.body.append(container);
  });

  afterEach(() => {
    app?.unmount();
    container.remove();
    localStorage.clear();
  });

  it('renders a nonblank label for every supported locale', () => {
    expect(languageList.value).toHaveLength(2);
    expect(languageList.value.every((option) => String(option.content ?? '').trim().length > 0)).toBe(true);
  });

  it('persists English when the dropdown item click passes the option object', async () => {
    app = createApp(LanguageSwitcher);
    app.component('t-button', TButton);
    app.component('t-dropdown', TDropdown);
    app.component('t-dropdown-menu', TDropdownMenu);
    app.component('t-dropdown-item', TDropdownItemObject);
    app.mount(container);
    await nextTick();

    container.querySelectorAll('button')[1]?.click();
    await nextTick();

    expect(i18n.global.locale.value).toBe('en_US');
    const stored = localStorage.getItem(localeConfigKey);
    expect([stored, stored === null ? null : stored.replaceAll('"', '')]).toContain('en_US');
  });

  it('also switches when the click passes the plain value per the type declaration', async () => {
    app = createApp(LanguageSwitcher);
    app.component('t-button', TButton);
    app.component('t-dropdown', TDropdown);
    app.component('t-dropdown-menu', TDropdownMenu);
    app.component('t-dropdown-item', TDropdownItemPlain);
    app.mount(container);
    await nextTick();

    container.querySelectorAll('button')[1]?.click();
    await nextTick();

    expect(i18n.global.locale.value).toBe('en_US');
    expect(localStorage.getItem(localeConfigKey)).toContain('en_US');
  });
});
