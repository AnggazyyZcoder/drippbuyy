import React from "react";
import { motion } from "motion/react";
import { ShieldCheck, ShieldAlert, RefreshCw, Clock, Activity, ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { DatabaseSchema, ProductStatus } from "../types";

interface StatusProps {
  db: DatabaseSchema | null;
}

export default function Status({ db }: StatusProps) {
  const getStatusColor = (status: ProductStatus) => {
    switch (status) {
      case 'UNDETECTED': return 'text-green-500 bg-green-500/10 border-green-500/20';
      case 'TESTING': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
      case 'UPDATING': return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
      case 'MAINTENANCE': return 'text-red-500 bg-red-500/10 border-red-500/20';
      default: return 'text-gray-500 bg-gray-500/10 border-gray-500/20';
    }
  };

  const getStatusIcon = (status: ProductStatus) => {
    switch (status) {
      case 'UNDETECTED': return <ShieldCheck size={18} />;
      case 'TESTING': return <Activity size={18} />;
      case 'UPDATING': return <RefreshCw size={18} className="animate-spin" />;
      case 'MAINTENANCE': return <ShieldAlert size={18} />;
      default: return <Clock size={18} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] p-4 md:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-12 flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex flex-col items-center gap-4 md:flex-row">
            <Link 
              to="/login" 
              className="group flex items-center gap-2 rounded-xl border-2 border-purple-900/50 bg-[#111] px-4 py-2 text-sm font-black uppercase tracking-widest text-gray-400 transition-all hover:border-purple-500 hover:text-white"
            >
              <ChevronLeft size={18} className="transition-transform group-hover:-translate-x-1" />
              Back
            </Link>
            <div className="text-center md:text-left">
              <h1 className="text-4xl font-black uppercase tracking-tighter text-white">System Status</h1>
              <p className="text-sm font-bold uppercase tracking-widest text-purple-500">Real-time Cheat Security Monitor</p>
            </div>
          </div>
          
          <div className="flex gap-4">
            <div className="flex items-center gap-2 rounded-2xl border-2 border-purple-900/50 bg-[#111] px-6 py-3">
              <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-black uppercase tracking-widest text-white">Systems Online</span>
            </div>
          </div>
        </div>

        <div className="grid gap-6">
          {db?.products && db.products.length > 0 ? (
            db.products.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="group relative overflow-hidden rounded-3xl border-4 border-purple-600 bg-[#111] p-6 shadow-[10px_10px_0px_0px_rgba(147,51,234,0.1)] transition-all hover:shadow-[15px_15px_0px_0px_rgba(147,51,234,0.2)]"
              >
                <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
                  <div className="flex items-center gap-6">
                    <div className="relative h-20 w-20 overflow-hidden rounded-2xl border-2 border-purple-500/30">
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black uppercase tracking-tighter text-white">{product.name}</h3>
                      <p className="text-xs font-bold uppercase tracking-widest text-gray-500">{product.description.substring(0, 60)}...</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-4 md:items-end">
                    <div className={`flex items-center gap-3 rounded-2xl border-2 px-6 py-3 font-black uppercase tracking-widest ${getStatusColor(product.status)}`}>
                      {getStatusIcon(product.status)}
                      {product.status}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-600">
                      <Clock size={12} />
                      Last Check: {new Date().toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-6 rounded-full bg-purple-900/20 p-8">
                <Activity size={64} className="text-purple-500 opacity-20" />
              </div>
              <h3 className="text-2xl font-black uppercase text-white">No Products Found</h3>
              <p className="max-w-xs text-sm font-bold text-gray-500">We are currently updating our product list. Please check back later.</p>
            </div>
          )}
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-4">
          {[
            { label: 'Undetected', color: 'bg-green-500', desc: 'Safe to use' },
            { label: 'Testing', color: 'bg-yellow-500', desc: 'Use with caution' },
            { label: 'Updating', color: 'bg-blue-500', desc: 'Wait for update' },
            { label: 'Maintenance', color: 'bg-red-500', desc: 'Down for repair' },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border-2 border-purple-900/50 bg-[#111] p-4 text-center">
              <div className={`mx-auto mb-2 h-2 w-12 rounded-full ${item.color}`} />
              <div className="text-xs font-black uppercase text-white">{item.label}</div>
              <div className="text-[10px] font-bold text-gray-500 uppercase">{item.desc}</div>
            </div>
          ))}
        </div>

        <footer className="mt-20 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-gray-600">
            &copy; {new Date().getFullYear()} Drip Client Status Monitor. All Rights Reserved.
          </p>
        </footer>
      </div>
    </div>
  );
}
