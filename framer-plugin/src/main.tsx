import "framer-plugin/framer.css";

import React from "react";
import { createRoot } from "react-dom/client";
import { framer } from "framer-plugin";
import { App } from "./App";
import "./styles.css";

// Framer plugins are sized via showUI(). Pick a comfortable canvas-panel size
// — Framer enforces minimums per docs, so we set generous defaults.
framer.showUI({
  position: "top right",
  width: 320,
  height: 540,
});

const container = document.getElementById("root");
if (!container) throw new Error("#root not found");
createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
