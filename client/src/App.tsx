import { BrowserRouter, useRoutes } from "react-router";
import { appRoutes } from "./appRoutes";
import { Toaster } from "./components/ui/sonner";
import { TooltipProvider } from "./components/ui/tooltip";

function AppRoutes() {
  return useRoutes(appRoutes);
}

export default function App() {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
      <Toaster richColors closeButton />
    </TooltipProvider>
  );
}
