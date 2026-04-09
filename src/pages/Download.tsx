import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Download as DownloadIcon, ShieldCheck, Zap, ArrowRight, RefreshCw } from "lucide-react";
import { DatabaseSchema } from "../types";

interface DownloadProps {
  db: DatabaseSchema | null;
}

export default function Download({ db }: DownloadProps) {
  const [progress, setProgress] = useState(0);
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    if (progress < 100) {
      const timer = setTimeout(() => setProgress(prev => prev + 2), 50);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => setIsRedirecting(true), 1000);
      return () => clearTimeout(timer);
    }
  }, [progress]);

  useEffect(() => {
    if (isRedirecting && db?.settings.apkDownloadLink) {
      const timer = setTimeout(() => {
        window.location.href = db.settings.apkDownloadLink;
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isRedirecting, db]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] p-4">
      <div className="relative w-full max-w-lg">
        {/* Background Glow */}
        <div className="absolute -inset-4 rounded-[40px] bg-purple-600/20 blur-3xl" />

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative overflow-hidden rounded-[40px] border-4 border-purple-600 bg-[#111] p-8 shadow-[20px_20px_0px_0px_rgba(147,51,234,0.2)] md:p-12"
        >
          <AnimatePresence mode="wait">
            {!isRedirecting ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex flex-col items-center text-center"
              >
                <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-3xl bg-purple-600 text-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                  <DownloadIcon size={48} className="animate-bounce" />
                </div>

                <h1 className="mb-2 text-4xl font-black uppercase tracking-tighter text-white">
                  Preparing <span className="text-purple-500">Download</span>
                </h1>
                <p className="mb-8 text-sm font-bold uppercase tracking-widest text-gray-500">
                  Version {db?.settings.apkVersion || "1.0.0"} • Secure & Encrypted
                </p>

                <div className="mb-12 w-full space-y-4">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-gray-400">
                    <span>Scanning for Viruses</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-4 w-full overflow-hidden rounded-full border-2 border-purple-900/50 bg-[#0a0a0a]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      className="h-full bg-purple-600 shadow-[0_0_20px_rgba(147,51,234,0.5)]"
                    />
                  </div>
                </div>

                <div className="grid w-full grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                    <ShieldCheck className="text-green-500" size={20} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-white">Verified</span>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                    <Zap className="text-yellow-500" size={20} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-white">Fast Link</span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="redirect"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center text-center"
              >
                <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-3xl bg-green-600 text-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                  <RefreshCw size={48} className="animate-spin" />
                </div>

                <h1 className="mb-2 text-4xl font-black uppercase tracking-tighter text-white">
                  Redirecting <span className="text-green-500">Now</span>
                </h1>
                <p className="mb-8 text-sm font-bold uppercase tracking-widest text-gray-500">
                  You are being redirected to our secure server...
                </p>

                <div className="flex items-center gap-4 rounded-2xl border-2 border-green-900/50 bg-green-900/10 px-8 py-4">
                  <span className="text-sm font-black uppercase tracking-widest text-green-500">
                    Connecting to Mediafire
                  </span>
                  <ArrowRight className="animate-pulse text-green-500" size={20} />
                </div>

                <p className="mt-8 text-[10px] font-bold uppercase tracking-widest text-gray-600">
                  If you are not redirected in 5 seconds, <a href={db?.settings.apkDownloadLink} className="text-purple-500 underline">click here</a>.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
