/**
 * DNDL 2.0 runtime 只提供网页壳实际使用的方法。
 * 上游 js/dndl.js 是普通脚本，挂载 window.DNDL，不随 npm 包发布类型。
 */
export {};

declare global {
  interface Window {
    DNDL?: {
      motion: {
        press(element: Element | null): void;
      };
    };
  }
}
