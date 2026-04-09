import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Eye, EyeOff, Lock, User as UserIcon, Phone } from "lucide-react";
import { DatabaseSchema, User } from "../types";
import { api } from "../services/api";
import Captcha from "../components/Captcha";
import Swal from "sweetalert2";

interface RegisterProps {
  db: DatabaseSchema | null;
  onRefresh: () => void;
}

export default function Register({ db, onRefresh }: RegisterProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const navigate = useNavigate();

  const validatePassword = (pass: string) => {
    return pass.length >= 8 && /[A-Z]/.test(pass) && /[0-9]/.test(pass);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;

    if (!validatePassword(password)) {
      Swal.fire({
        title: "Weak Password",
        text: "Password must be at least 8 characters long, contain an uppercase letter and a number.",
        icon: "warning",
        background: "#1a1a1a",
        color: "#fff",
      });
      return;
    }

    if (!isCaptchaValid) {
      Swal.fire({ icon: 'error', title: 'Captcha Invalid', text: 'Please solve the math problem correctly.', background: '#1a1a1a', color: '#fff' });
      return;
    }

    setIsRegistering(true);

    const userExists = db.users.find((u) => u.username === username);

    if (userExists) {
      Swal.fire({
        title: "Error",
        text: "Username already exists!",
        icon: "error",
        background: "#1a1a1a",
        color: "#fff",
      });
      setIsRegistering(false);
      return;
    }

    const newUser: User = {
      username,
      password,
      whatsapp,
      securityQuestion,
      securityAnswer: securityAnswer.toLowerCase(),
      balance: 0,
      role: "user",
    };

    try {
      const updatedDb = {
        ...db,
        users: [...db.users, newUser],
      };

      await api.updateDb(updatedDb);
      onRefresh();

      Swal.fire({
        title: "Success!",
        text: "Account created successfully. You can now login.",
        icon: "success",
        background: "#1a1a1a",
        color: "#fff",
      });

      navigate("/login");
    } catch (error) {
      Swal.fire({
        title: "Error",
        text: "Failed to register. Please try again.",
        icon: "error",
        background: "#1a1a1a",
        color: "#fff",
      });
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md overflow-hidden rounded-2xl border-4 border-purple-600 bg-[#111] p-8 shadow-[10px_10px_0px_0px_rgba(147,51,234,1)]"
      >
        <div className="mb-8 flex flex-col items-center">
          <motion.img
            src="https://cdn-uploads.huggingface.co/production/uploads/noauth/8W2qfrJxJ0G0EplunCycM.jpeg"
            alt="Logo"
            className="mb-4 h-24 w-24 rounded-2xl border-2 border-purple-500"
          />
          <h2 className="text-3xl font-black uppercase tracking-tighter text-white">
            Create Account
          </h2>
          <p className="text-sm text-gray-400">Join Drip Client community</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-5">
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
                className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-3 pl-11 pr-4 text-white outline-none focus:border-purple-500"
                placeholder="Choose username"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-widest text-purple-400">
              WhatsApp Number
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-3 pl-11 pr-4 text-white outline-none focus:border-purple-500"
                placeholder="628123456789"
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
                className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-3 pl-11 pr-12 text-white outline-none focus:border-purple-500"
                placeholder="Create password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <p className="text-[10px] text-gray-500">Min 8 chars, 1 uppercase, 1 number</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-widest text-purple-400">
              Security Question
            </label>
            <select
              required
              value={securityQuestion}
              onChange={(e) => setSecurityQuestion(e.target.value)}
              className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-3 px-4 text-white outline-none focus:border-purple-500"
            >
              <option value="" disabled>Select a question</option>
              <option value="What is your pet's name?">What is your pet's name?</option>
              <option value="What is your mother's maiden name?">What is your mother's maiden name?</option>
              <option value="What was your first school?">What was your first school?</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-widest text-purple-400">
              Security Answer
            </label>
            <input
              type="text"
              required
              value={securityAnswer}
              onChange={(e) => setSecurityAnswer(e.target.value)}
              className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-3 px-4 text-white outline-none focus:border-purple-500"
              placeholder="Your answer"
            />
          </div>

          <Captcha onValidate={setIsCaptchaValid} />

          <button
            type="submit"
            disabled={isRegistering}
            className="w-full rounded-xl bg-purple-600 py-4 font-black uppercase tracking-widest text-white transition-all hover:bg-purple-500 active:scale-95 disabled:opacity-50"
          >
            {isRegistering ? "Creating Account..." : "Register"}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-sm text-gray-400">
            Sudah punya akun?{" "}
            <Link
              to="/login"
              className="font-bold text-purple-500 hover:underline"
            >
              Login Disini
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
