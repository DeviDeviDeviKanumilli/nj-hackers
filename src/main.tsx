import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
// Base styles first, so section styles can override them.
import "./styles/base.css";
import App from "./App";
import "./experiments/rounded-corners.css";
import "./experiments/hidden-page-scrollbar.css";
import "./experiments/home-boot.css";

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App path={window.location.pathname} />
  </StrictMode>
);

// The production build ships the page prerendered (scripts/prerender.mjs); pick it up where it is.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
