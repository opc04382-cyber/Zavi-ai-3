import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
import { AnimaProvider } from "@animaapp/playground-react-sdk";
import { ensureAnimaFallback } from "./lib/animaFallback";
import App from "./App";
import "./style.css";

ensureAnimaFallback();

function setAttributes(element: Element, attributes: Record<string, string>) {
  for (const [name, value] of Object.entries(attributes)) {
    try {
      element.setAttribute(name, value);
    } catch {
      // a name the DOM does not accept
    }
  }
}

setAttributes(document.documentElement, {
  lang: "en",
  "data-rh": "lang",
  style: "",
});

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root container with id 'root' was not found.");
}

createRoot(rootElement).render(
  <StrictMode>
    <AnimaProvider>
      <App />
    </AnimaProvider>
  </StrictMode>,
);
