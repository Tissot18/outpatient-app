import React, { useState } from "react";
import { useAuth } from "../services/auth";
import Login from "../pages/Login";
import Register from "../pages/Register";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-500">Loading…</div>
      </div>
    );
  }

  if (!user) {
    return mode === "login" ? (
      <Login onSwitchToRegister={() => setMode("register")} />
    ) : (
      <Register onSwitchToLogin={() => setMode("login")} />
    );
  }

  return <>{children}</>;
}