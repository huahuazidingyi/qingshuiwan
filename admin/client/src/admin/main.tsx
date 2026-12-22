import { createRoot } from "react-dom/client";
import AdminApp from "./AdminApp";
import "../index.css";
import "./admin.css";

createRoot(document.getElementById("admin-root")!).render(<AdminApp />);
