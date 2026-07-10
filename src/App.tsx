import { useState } from "react";
import type { AppMode } from "./types";
import { DishesProvider } from "./hooks/useDishes.tsx";
import ModeSelect from "./components/ModeSelect";
import OrderView from "./components/OrderView";
import MenuView from "./components/MenuView";
import ManageView from "./components/ManageView";
import "./App.css";

export default function App() {
  const [mode, setMode] = useState<AppMode>("select");

  return (
    <DishesProvider>
      <div className="app">
        {mode === "select" && <ModeSelect onSelect={setMode} />}
        {mode === "ordering" && <OrderView onBack={() => setMode("select")} />}
        {mode === "cook" && <MenuView onBack={() => setMode("select")} />}
        {mode === "manage" && <ManageView onBack={() => setMode("select")} />}
      </div>
    </DishesProvider>
  );
}
