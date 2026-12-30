/** The few Nuxt composables the runtime plugin uses, backed by plain data. */
export const app = {
  config: {} as Record<string, unknown>,
  headers: {} as Record<string, string>,
  url: 'https://example.com/',
  /** Survives from the server run to the client run, like the real payload. */
  payload: new Map<string, { value: unknown }>(),
};

export const defineNuxtPlugin = <T>(plugin: T): T => plugin;
export const useRuntimeConfig = () => ({ public: { localeMatch: app.config } });
export const useRequestHeaders = () => app.headers;
export const useRequestURL = () => new URL(app.url);
export function useState(key: string, init: () => unknown) {
  if (!app.payload.has(key)) app.payload.set(key, { value: init() });
  return app.payload.get(key);
}
