import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyStandaloneClass, registerServiceWorker } from "./lib/pwa";

registerServiceWorker();
applyStandaloneClass();

createRoot(document.getElementById("root")!).render(<App />);
