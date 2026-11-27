import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App";

import { DatabaseProvider } from "./context/DatabaseContext";

const root = document.getElementById("root");
if (!root) throw new Error("Missing QuickDB root");

createRoot(root).render(
  <BrowserRouter>
    <StrictMode>
      <DatabaseProvider>
        <App />
      </DatabaseProvider>
    </StrictMode>
  </BrowserRouter>
);
