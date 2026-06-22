import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppShell from "@/components/AppShell";
import AdminPage from "@/pages/AdminPage";
import Home from "@/pages/Home";
import ProfilePage from "@/pages/ProfilePage";
import TablePage from "@/pages/TablePage";
import { useAppStore } from "@/store/useAppStore";

export default function App() {
  const sessionUser = useAppStore((state) => state.sessionUser);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/table" element={sessionUser ? <TablePage /> : <Navigate to="/" replace />} />
          <Route path="/profile" element={sessionUser ? <ProfilePage /> : <Navigate to="/" replace />} />
          <Route path="/admin" element={sessionUser ? <AdminPage /> : <Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
