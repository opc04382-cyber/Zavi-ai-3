import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { SupabaseProvider } from "./contexts/SupabaseContext";
import "./style.css";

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
    <ErrorBoundary>
      <SupabaseProvider>
        <App />
      </SupabaseProvider>
    </ErrorBoundary>
  </StrictMode>,
);
