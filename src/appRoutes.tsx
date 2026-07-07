import type { RouteObject } from "react-router";
import AppLayout from "./components/AppLayout";
import RequireWallet from "./components/RequireWallet";
import CreateTokenPage from "./pages/CreateTokenPage";
import DashboardPage from "./pages/DashboardPage";
import HomePage from "./pages/home/HomePage";
import NotFoundPage from "./pages/NotFoundPage";

export const appRoutes: RouteObject[] = [
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "create", element: <CreateTokenPage /> },
      {
        path: "dashboard",
        element: (
          <RequireWallet>
            <DashboardPage />
          </RequireWallet>
        ),
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
];
