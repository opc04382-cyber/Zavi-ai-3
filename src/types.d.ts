/// <reference types="vite/client" />
import type React from "react";

declare module "react" {
  // The site's CSS custom properties, set inline.
  interface CSSProperties {
    [property: `--${string}`]: string;
  }
}

export interface ZaviDesktopBridge {
  isDesktop: boolean;
  platform: string;
  appName: string;
  appVersion: string;
  openExternal: (url: string) => Promise<boolean>;
}

declare global {
  interface Window {
    zaviDesktop?: ZaviDesktopBridge;
  }
}
