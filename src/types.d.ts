/// <reference types="vite/client" />

declare module "react" {
  interface CSSProperties {
    [property: `--${string}`]: string;
  }
}

export interface DesktopBridge {
  isDesktop: boolean;
  platform: string;
  appName: string;
  appVersion: string;
  openExternal: (url: string) => Promise<boolean>;
}

declare global {
  interface Window {
    faizanDesktop?: DesktopBridge;
    zaviDesktop?: DesktopBridge;
  }
}
