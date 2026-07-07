import type { RouteObject } from "react-router";
import AppLayout from "./components/AppLayout";
import CreateTokenPage from "./pages/CreateTokenPage";
import DashboardPage from "./pages/DashboardPage";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";

export const appRoutes: RouteObject[] = [
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "create", element: <CreateTokenPage /> },
      { path: "dashboard", element: <DashboardPage /> },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
];
