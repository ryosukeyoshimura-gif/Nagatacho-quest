import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import NagatachoRPG from "./NagatachoRPG.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <NagatachoRPG />
  </StrictMode>
);
