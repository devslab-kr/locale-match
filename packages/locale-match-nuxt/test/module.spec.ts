import { chineseGuard } from '@devslab/locale-match';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const warn = vi.hoisted(() => vi.fn());
vi.mock('@nuxt/kit', () => ({
  addImports: () => {},
  addPlugin: () => {},
  createResolver: () => ({ resolve: (path: string) => path }),
  defineNuxtModule: (definition: unknown) => definition,
  useLogger: () => ({ warn }),
}));

import localeMatchModule, { type ModuleOptions } from '../src/module.js';

function setup(guards?: ModuleOptions['guards']) {
  const nuxt = { options: { runtimeConfig: { public: {} as Record<string, unknown> } } };
  const { setup } = localeMatchModule as unknown as {
    setup(options: ModuleOptions, app: typeof nuxt): void;
  };
  setup({ supported: ['ko', 'zh-TW'], fallback: 'ko', guards }, nuxt);
  return nuxt.options.runtimeConfig.public.localeMatch as { autoGuards: boolean };
}

describe('Nuxt module guards option', () => {
  beforeEach(() => warn.mockClear());

  it('passes "no guards" through and keeps the automatic ones by default', () => {
    expect(setup([]).autoGuards).toBe(false);
    expect(setup().autoGuards).toBe(true);
    expect(setup('auto').autoGuards).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it('says so when it has to ignore custom guards', () => {
    expect(setup([chineseGuard('traditional')]).autoGuards).toBe(true);
    expect(warn).toHaveBeenCalledOnce();
  });
});
