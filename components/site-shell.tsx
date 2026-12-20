"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { Footer } from "./contacts";
import { Header } from "./header";
import { MeasureModal } from "./measure-modal";
import { MobileBar } from "./mobile-bar";
import { CartDrawer } from "./cart-drawer";
import { CartProvider } from "./cart-provider";
const OpenMeasureContext = createContext<(() => void) | null>(null);

export function ProductMeasureButton() {
  const openMeasure = useContext(OpenMeasureContext);
  return <button type="button" className="button-light" onClick={openMeasure ?? undefined}>Записатися на замір</button>;
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const [modal, setModal] = useState(false);
  const openMeasure = useCallback(() => setModal(true), []);
  return <CartProvider><OpenMeasureContext.Provider value={openMeasure}><Header onMeasure={openMeasure} />{children}<Footer /><MobileBar /><CartDrawer /><MeasureModal open={modal} onClose={() => setModal(false)} /></OpenMeasureContext.Provider></CartProvider>;
}
