import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner";

// Pages
import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/Dashboard";
import AutomationsPage from "./pages/AutomationsPage";
import RecordingsPage from "./pages/RecordingsPage";
import OrchestratorPage from "./pages/OrchestratorPage";
import AdminPanel from "./pages/AdminPanel";
import APITokensPage from "./pages/APITokensPage";
import ExtensionPage from "./pages/ExtensionPage";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Axios interceptor for auth
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/" />;
};

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={user ? <Navigate to="/dashboard" /> : <LandingPage setUser={setUser} />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <LandingPage setUser={setUser} defaultTab="register" />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <LandingPage setUser={setUser} defaultTab="login" />} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <Dashboard user={user} setUser={setUser} />
              </PrivateRoute>
            }
          />
          <Route
            path="/automations"
            element={
              <PrivateRoute>
                <AutomationsPage user={user} setUser={setUser} />
              </PrivateRoute>
            }
          />
          <Route
            path="/recordings"
            element={
              <PrivateRoute>
                <RecordingsPage user={user} setUser={setUser} />
              </PrivateRoute>
            }
          />
          <Route
            path="/orchestrator"
            element={
              <PrivateRoute>
                <OrchestratorPage user={user} setUser={setUser} />
              </PrivateRoute>
            }
          />
          <Route
            path="/tokens"
            element={
              <PrivateRoute>
                <APITokensPage user={user} setUser={setUser} />
              </PrivateRoute>
            }
          />
          <Route
            path="/extension"
            element={
              <PrivateRoute>
                <ExtensionPage user={user} setUser={setUser} />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <PrivateRoute>
                <AdminPanel user={user} setUser={setUser} />
              </PrivateRoute>
            }
          />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;
