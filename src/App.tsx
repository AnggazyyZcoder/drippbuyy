import { useState, useEffect, lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import LoadingScreen from "./components/LoadingScreen";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Home = lazy(() => import("./pages/Home"));
const Admin = lazy(() => import("./pages/Admin"));
const Reseller = lazy(() => import("./pages/Reseller"));
const Status = lazy(() => import("./pages/Status"));
const Download = lazy(() => import("./pages/Download"));
const Storefront = lazy(() => import("./pages/Storefront"));

import { User, DatabaseSchema } from "./types";
import { api, INITIAL_DB } from "./services/api";
import { initSecurity } from "./lib/security";
import Swal from "sweetalert2";

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [db, setDb] = useState<DatabaseSchema | null>(null);

  useEffect(() => {
    initSecurity();
    fetchDb();
    
    // Periodic refresh every 30 seconds
    const interval = setInterval(fetchDb, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDb = async () => {
    try {
      const data = await api.getDb();
      
      // Ensure resellerDiscounts exists (migration for old bins)
      let needsUpdate = false;
      if (data && data.settings && !data.settings.resellerDiscounts) {
        data.settings.resellerDiscounts = INITIAL_DB.settings.resellerDiscounts;
        needsUpdate = true;
      }

      if (data && data.settings && !data.settings.apkDownloadLink) {
        data.settings.apkDownloadLink = INITIAL_DB.settings.apkDownloadLink;
        data.settings.apkVersion = INITIAL_DB.settings.apkVersion;
        needsUpdate = true;
      }

      // Ensure products have a status
      if (data && data.products) {
        data.products = data.products.map(p => {
          if (!p.status) {
            p.status = 'UNDETECTED';
            needsUpdate = true;
          }
          return p;
        });
      }

      if (needsUpdate) {
        await api.updateDb(data);
      }
      
      setDb(data);
    } catch (error) {
      console.error("Failed to fetch DB, initializing with defaults...");
      // If error (e.g. bin empty or not found), initialize it
      try {
        await api.updateDb(INITIAL_DB);
        setDb(INITIAL_DB);
      } catch (initError) {
        console.error("Critical: Could not initialize DB", initError);
        Swal.fire({
          icon: 'error',
          title: 'Database Error',
          text: 'Please check your JSONBin credentials in .env',
          background: '#1a1a1a',
          color: '#fff'
        });
      }
    }
  };

  const handleLogin = (userData: User) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
    }
  }, []);

  // Sync user with DB data whenever DB or user changes
  useEffect(() => {
    if (db && user) {
      const freshUserData = db.users.find(u => u.username === user.username);
      if (freshUserData && JSON.stringify(freshUserData) !== JSON.stringify(user)) {
        setUser(freshUserData);
        localStorage.setItem("user", JSON.stringify(freshUserData));
      }
    }
  }, [db, user]);

  return (
    <Router>
      <AnimatePresence mode="wait">
        {isLoading ? (
          <LoadingScreen onComplete={() => setIsLoading(false)} />
        ) : (
          <div className="min-h-screen bg-[#0a0a0a] text-white selection:bg-purple-500 selection:text-white">
            <div className="bg-animate" />
            <Suspense fallback={<div className="flex h-screen items-center justify-center bg-[#0a0a0a] text-purple-500 font-black">LOADING...</div>}>
              <Routes>
                <Route 
                  path="/login" 
                  element={user ? <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'reseller' ? '/reseller' : '/home'} /> : <Login onLogin={handleLogin} db={db} />} 
                />
                <Route path="/status" element={<Status db={db} />} />
                <Route path="/download" element={<Download db={db} />} />
                <Route path="/store/:resellerName" element={<Storefront db={db} onRefresh={fetchDb} />} />
                <Route 
                  path="/register" 
                  element={user ? <Navigate to="/home" /> : <Register db={db} onRefresh={fetchDb} />} 
                />
                <Route 
                  path="/home" 
                  element={user ? (user.role === 'admin' ? <Navigate to="/admin" /> : user.role === 'reseller' ? <Navigate to="/reseller" /> : <Home user={user} db={db} onRefresh={fetchDb} onLogout={handleLogout} onUpdateUser={setUser} />) : <Navigate to="/login" />} 
                />
                <Route 
                  path="/admin" 
                  element={user?.role === 'admin' ? <Admin user={user} db={db} onRefresh={fetchDb} onLogout={handleLogout} onUpdateUser={setUser} /> : <Navigate to={user ? (user.role === 'reseller' ? '/reseller' : '/home') : '/login'} />} 
                />
                <Route 
                  path="/reseller" 
                  element={user?.role === 'reseller' ? <Reseller user={user} db={db} onRefresh={fetchDb} onLogout={handleLogout} onUpdateUser={setUser} /> : <Navigate to={user ? (user.role === 'admin' ? '/admin' : '/home') : '/login'} />} 
                />
                <Route path="/" element={<Navigate to="/login" />} />
              </Routes>
            </Suspense>
          </div>
        )}
      </AnimatePresence>
    </Router>
  );
}
