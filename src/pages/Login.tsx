import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Eye, EyeOff, Lock, User as UserIcon, Activity, Download as DownloadIcon } from "lucide-react";
import { DatabaseSchema, User } from "../types";
import { api } from "../services/api";
import Captcha from "../components/Captcha";
import Swal from "sweetalert2";

interface LoginProps {
  onLogin: (user: User) => void;
  db: DatabaseSchema | null;
}

export default function Login({ onLogin, db }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotUsername, setForgotUsername] = useState("");
  const [forgotAnswer, setForgotAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [foundUser, setFoundUser] = useState<User | null>(null);
  const navigate = useNavigate();

  const handleForgot = async () => {
    if (!db) return;
    if (forgotStep === 1) {
      const user = db.users.find(u => u.username === forgotUsername);
      if (!user || !user.securityQuestion) {
        Swal.fire({ icon: 'error', title: 'User not found or no security question set', background: '#1a1a1a', color: '#fff' });
        return;
      }
      setFoundUser(user);
      setForgotStep(2);
    } else if (forgotStep === 2) {
      if (foundUser?.securityAnswer === forgotAnswer.toLowerCase()) {
        setForgotStep(3);
      } else {
        Swal.fire({ icon: 'error', title: 'Incorrect Answer', background: '#1a1a1a', color: '#fff' });
      }
    } else if (forgotStep === 3) {
      if (newPassword.length < 8) {
        Swal.fire({ icon: 'error', title: 'Password too short', background: '#1a1a1a', color: '#fff' });
        return;
      }
      try {
        const updatedUsers = db.users.map(u => 
          u.username === forgotUsername ? { ...u, password: newPassword } : u
        );
        await api.updateDb({ ...db, users: updatedUsers });
        Swal.fire({ icon: 'success', title: 'Password Reset Successful', background: '#1a1a1a', color: '#fff' });
        setShowForgot(false);
        setForgotStep(1);
        setForgotUsername("");
        setForgotAnswer("");
        setNewPassword("");
      } catch (e) {
        Swal.fire({ icon: 'error', title: 'Failed to reset password', background: '#1a1a1a', color: '#fff' });
      }
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;

    if (!isCaptchaValid) {
      Swal.fire({ icon: 'error', title: 'Captcha Invalid', text: 'Please solve the math problem correctly.', background: '#1a1a1a', color: '#fff' });
      return;
    }

    setIsLoggingIn(true);

    // Simulate validation delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const foundUser = db.users.find(
      (u) => u.username === username && u.password === password
    );

    if (foundUser) {
      Swal.fire({
        title: `Welcome ${username}!`,
        text: "Redirecting to dashboard...",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
        background: "#1a1a1a",
        color: "#fff",
      });

      setTimeout(() => {
        onLogin(foundUser);
        if (foundUser.role === "admin") {
          navigate("/admin");
        } else if (foundUser.role === "reseller") {
          navigate("/reseller");
        } else {
          navigate("/home");
        }
      }, 2000);
    } else {
      Swal.fire({
        title: "Invalid Credentials",
        text: "Please check your username and password.",
        icon: "error",
        background: "#1a1a1a",
        color: "#fff",
      });
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md overflow-hidden rounded-2xl border-4 border-purple-600 bg-[#111] p-8 shadow-[10px_10px_0px_0px_rgba(147,51,234,1)]"
      >
        <div className="mb-8 flex flex-col items-center">
          <motion.img
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            src="https://cdn-uploads.huggingface.co/production/uploads/noauth/8W2qfrJxJ0G0EplunCycM.jpeg"
            alt="Logo"
            className="mb-4 h-24 w-24 rounded-2xl border-2 border-purple-500 shadow-lg shadow-purple-500/20"
          />
          <h2 className="text-3xl font-black uppercase tracking-tighter text-white">
            Login To Dashboard
          </h2>
          <p className="text-sm text-gray-400">Enter your credentials to continue</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-widest text-purple-400">
              Username
            </label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-3 pl-11 pr-4 text-white outline-none transition-all focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                placeholder="Enter username"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-widest text-purple-400">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-3 pl-11 pr-12 text-white outline-none transition-all focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                placeholder="Enter password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-purple-400"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <Captcha onValidate={setIsCaptchaValid} />

          <div className="flex items-center justify-between">
            <label className="flex cursor-pointer items-center space-x-2 text-sm text-gray-400">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-purple-900 bg-[#0a0a0a] text-purple-600 focus:ring-purple-500"
              />
              <span>Remember Me</span>
            </label>
            <button 
              type="button"
              onClick={() => setShowForgot(true)}
              className="text-sm font-bold text-purple-500 hover:underline"
            >
              Lupa Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="group relative w-full overflow-hidden rounded-xl bg-purple-600 py-4 font-black uppercase tracking-widest text-white transition-all hover:bg-purple-500 active:scale-95 disabled:opacity-50"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              {isLoggingIn ? "Authenticating..." : "Login"}
            </span>
            <motion.div
              className="absolute inset-0 z-0 bg-gradient-to-r from-purple-400 to-purple-600 opacity-0 transition-opacity group-hover:opacity-100"
              initial={false}
              animate={isLoggingIn ? { x: ["-100%", "100%"] } : {}}
              transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
            />
          </button>
        </form>

        <div className="mt-8 flex flex-col items-center gap-4 text-center">
          <p className="text-sm text-gray-400">
            Tidak punya akun?{" "}
            <Link
              to="/register"
              className="font-bold text-purple-500 hover:text-purple-400 hover:underline"
            >
              Daftar Sekarang
            </Link>
          </p>
          
          <Link 
            to="/status" 
            className="flex items-center gap-2 rounded-xl border-2 border-purple-900/30 bg-purple-900/10 px-6 py-2 text-xs font-black uppercase tracking-widest text-purple-400 transition-all hover:border-purple-500 hover:bg-purple-600 hover:text-white"
          >
            <Activity size={14} />
            Check Cheat Status
          </Link>

          <Link 
            to="/download" 
            className="flex items-center gap-2 rounded-xl border-2 border-blue-900/30 bg-blue-900/10 px-6 py-2 text-xs font-black uppercase tracking-widest text-blue-400 transition-all hover:border-blue-500 hover:bg-blue-600 hover:text-white"
          >
            <DownloadIcon size={14} />
            Download APK
          </Link>
        </div>
      </motion.div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgot && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border-4 border-purple-600 bg-[#111] p-8 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Reset Password</h2>
                <button onClick={() => { setShowForgot(false); setForgotStep(1); }} className="text-gray-500 hover:text-white">
                  <Lock size={24} />
                </button>
              </div>

              <div className="space-y-6">
                {forgotStep === 1 && (
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-gray-500">Enter Username</label>
                    <input 
                      type="text" 
                      value={forgotUsername}
                      onChange={(e) => setForgotUsername(e.target.value)}
                      className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                      placeholder="Username"
                    />
                  </div>
                )}

                {forgotStep === 2 && foundUser && (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-purple-900/20 p-4">
                      <span className="text-[10px] font-black uppercase text-purple-400">Security Question</span>
                      <p className="font-bold text-white">{foundUser.securityQuestion}</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black uppercase text-gray-500">Your Answer</label>
                      <input 
                        type="text" 
                        value={forgotAnswer}
                        onChange={(e) => setForgotAnswer(e.target.value)}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="Answer"
                      />
                    </div>
                  </div>
                )}

                {forgotStep === 3 && (
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-gray-500">New Password</label>
                    <input 
                      type="password" 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                      placeholder="Min 8 characters"
                    />
                  </div>
                )}

                <button 
                  onClick={handleForgot}
                  className="w-full rounded-xl bg-purple-600 py-4 font-black uppercase tracking-widest text-white hover:bg-purple-500"
                >
                  {forgotStep === 3 ? "Update Password" : "Next"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
