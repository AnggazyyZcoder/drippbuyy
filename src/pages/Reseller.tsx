import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { 
  Send, History, DollarSign, Package, 
  User as UserIcon, Search, LogOut, Bell,
  ShieldCheck, TrendingUp, Key, CheckCircle2,
  AlertCircle, RefreshCw, LayoutDashboard, ShoppingCart,
  Store, Image as ImageIcon, Type, Info, Save
} from "lucide-react";
import { User, DatabaseSchema, Product, ResellerAction } from "../types";
import { api } from "../services/api";
import { cn } from "../lib/utils";
import Swal from "sweetalert2";

interface ResellerProps {
  user: User;
  db: DatabaseSchema | null;
  onRefresh: () => void;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
}

export default function Reseller({ user, db, onRefresh, onLogout, onUpdateUser }: ResellerProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'send' | 'history' | 'requests' | 'storefront'>('dashboard');
  const [targetUser, setTargetUser] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [keyToSend, setKeyToSend] = useState("");
  const [searchHistory, setSearchHistory] = useState("");
  const [productSearch, setProductSearch] = useState("");

  const handleSendKey = async () => {
    if (!db || !targetUser || !selectedProductId || !keyToSend) {
      Swal.fire({ icon: 'error', title: 'Missing Fields', text: 'Please fill all fields', background: '#1a1a1a', color: '#fff' });
      return;
    }

    const product = db.products.find(p => p.id === selectedProductId);
    if (!product) return;

    // For simplicity, we use the first price option as the reseller price
    const price = product.prices[0]?.price || 0;

    if (user.balance < price) {
      Swal.fire({ icon: 'error', title: 'Insufficient Balance', text: 'Please top up your reseller balance', background: '#1a1a1a', color: '#fff' });
      return;
    }

    const targetUserData = db.users.find(u => u.username === targetUser);
    if (!targetUserData) {
      Swal.fire({ icon: 'error', title: 'User Not Found', text: 'Target user does not exist', background: '#1a1a1a', color: '#fff' });
      return;
    }

    try {
      const action: ResellerAction = {
        id: `RES-${Date.now()}`,
        resellerName: user.username,
        targetUser: targetUser,
        productName: product.name,
        key: keyToSend,
        price: price,
        date: new Date().toISOString()
      };

      // Update DB: 
      // 1. Deduct balance from reseller
      // 2. Add transaction/key to target user
      // 3. Add reseller action log
      
      const updatedUsers = db.users.map(u => {
        if (u.username === user.username) return { ...u, balance: u.balance - price };
        return u;
      });

      const newTransaction = {
        id: `TRX-RES-${Date.now()}`,
        username: targetUser,
        productName: product.name,
        plan: product.prices[0]?.days || "Reseller",
        price: price,
        status: 'approved' as const,
        date: new Date().toISOString(),
        whatsapp: targetUserData.whatsapp || "",
        keys: [keyToSend]
      };

      await api.updateDb({
        ...db,
        users: updatedUsers,
        transactions: [newTransaction, ...db.transactions],
        resellerActions: [action, ...(db.resellerActions || [])]
      });

      // Update local user state
      const updatedReseller = { ...user, balance: user.balance - price };
      onUpdateUser(updatedReseller);
      localStorage.setItem("user", JSON.stringify(updatedReseller));

      onRefresh();
      setTargetUser("");
      setKeyToSend("");
      
      Swal.fire({ 
        icon: 'success', 
        title: 'Key Sent Successfully!', 
        text: `Sent ${product.name} key to ${targetUser}`,
        background: '#1a1a1a', 
        color: '#fff' 
      });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to process request', background: '#1a1a1a', color: '#fff' });
    }
  };

  const handleFulfillTransaction = async (trxId: string, key: string) => {
    if (!db || !key) return;
    const trx = db.transactions.find(t => t.id === trxId);
    if (!trx) return;

    if (user.balance < trx.price) {
      Swal.fire({ icon: 'error', title: 'Insufficient Balance', text: 'You need more balance to fulfill this request', background: '#1a1a1a', color: '#fff' });
      return;
    }

    try {
      const updatedTransactions = db.transactions.map(t => 
        t.id === trxId ? { ...t, status: 'approved' as const, keys: [key] } : t
      );

      const updatedUsers = db.users.map(u => 
        u.username === user.username ? { ...u, balance: u.balance - trx.price } : u
      );

      const action: ResellerAction = {
        id: `RES-FUL-${Date.now()}`,
        resellerName: user.username,
        targetUser: trx.username,
        productName: trx.productName,
        key: key,
        price: trx.price,
        date: new Date().toISOString()
      };

      await api.updateDb({
        ...db,
        users: updatedUsers,
        transactions: updatedTransactions,
        resellerActions: [action, ...(db.resellerActions || [])]
      });

      const updatedReseller = { ...user, balance: user.balance - trx.price };
      onUpdateUser(updatedReseller);
      localStorage.setItem("user", JSON.stringify(updatedReseller));

      onRefresh();
      Swal.fire({ icon: 'success', title: 'Transaction Fulfilled!', background: '#1a1a1a', color: '#fff' });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to fulfill request', background: '#1a1a1a', color: '#fff' });
    }
  };

  const stats = [
    { label: 'My Balance', value: `Rp ${user.balance.toLocaleString('id-ID')}`, icon: DollarSign, color: 'text-green-500' },
    { label: 'Keys Sent', value: db?.resellerActions?.filter(a => a.resellerName === user.username).length || 0, icon: Key, color: 'text-purple-500' },
    { label: 'Total Spent', value: `Rp ${db?.resellerActions?.filter(a => a.resellerName === user.username).reduce((acc, a) => acc + a.price, 0).toLocaleString('id-ID') || '0'}`, icon: TrendingUp, color: 'text-blue-500' },
    { label: 'Customers', value: new Set(db?.resellerActions?.filter(a => a.resellerName === user.username).map(a => a.targetUser)).size, icon: UserIcon, color: 'text-yellow-500' },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <header className="border-b-4 border-purple-600 bg-[#111] px-4 py-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-purple-600 p-3 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <ShieldCheck size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tighter text-white">Reseller Panel</h1>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Premium Partner Access</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] px-4 py-2 md:flex">
              <span className="text-xs font-black text-green-500">Rp</span>
              <span className="font-black text-white">Rp {user.balance.toLocaleString('id-ID')}</span>
            </div>
            <button onClick={onLogout} className="flex items-center gap-2 rounded-xl border-2 border-red-600/50 bg-red-600/10 px-4 py-2 text-sm font-black uppercase tracking-widest text-red-500 hover:bg-red-600 hover:text-white transition-all">
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 md:p-8">
        {/* Tabs */}
        <div className="mb-8 flex flex-wrap gap-2">
          {[
            { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
            { id: 'send', label: 'Send Key', icon: Send },
            { id: 'requests', label: 'Requests', icon: ShoppingCart },
            { id: 'storefront', label: 'My Store', icon: Store },
            { id: 'history', label: 'Logs', icon: History },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 rounded-xl border-2 px-6 py-3 font-black uppercase tracking-widest transition-all",
                activeTab === tab.id 
                ? 'border-purple-600 bg-purple-600 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]' 
                : 'border-purple-900/50 bg-[#111] text-gray-400 hover:border-purple-500'
              )}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="rounded-3xl border-4 border-purple-600 bg-[#111] p-6 shadow-[10px_10px_0px_0px_rgba(147,51,234,0.2)]">
          
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((stat, i) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={i} 
                    className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <stat.icon className={stat.color} size={24} />
                      <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                    </div>
                    <div className="text-2xl font-black text-white">{stat.value}</div>
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-widest">{stat.label}</div>
                  </motion.div>
                ))}
              </div>

              <div className="grid gap-8 lg:grid-cols-2">
                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white flex items-center gap-2">
                    <TrendingUp size={20} className="text-purple-500" />
                    Quick Actions
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      onClick={() => setActiveTab('send')}
                      className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-purple-900/50 bg-[#111] p-4 transition-all hover:border-purple-500 hover:bg-purple-600/10"
                    >
                      <Send className="text-purple-500" size={24} />
                      <span className="text-xs font-black uppercase text-white">Send Key</span>
                    </button>
                    <button 
                      onClick={() => onRefresh()}
                      className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-purple-900/50 bg-[#111] p-4 transition-all hover:border-purple-500 hover:bg-purple-600/10"
                    >
                      <RefreshCw className="text-purple-500" size={24} />
                      <span className="text-xs font-black uppercase text-white">Sync Data</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white flex items-center gap-2">
                    <Bell size={20} className="text-purple-500" />
                    Latest Broadcast
                  </h3>
                  <div className="rounded-xl bg-purple-900/10 p-4 border border-purple-900/30">
                    {db?.notifications && db.notifications.length > 0 ? (
                      <div>
                        <div className="font-black text-white">{db.notifications[0].title}</div>
                        <div className="text-xs text-gray-500 mt-1 line-clamp-2">{db.notifications[0].message}</div>
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500 italic">No new broadcast messages</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-black uppercase text-white flex items-center gap-2">
                    <Package size={20} className="text-purple-500" />
                    Available Products
                  </h3>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                    <input 
                      type="text" 
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search products..."
                      className="rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-2 pl-10 pr-4 text-sm text-white outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {db?.products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase())).map((p) => (
                    <div key={p.id} className="group relative overflow-hidden rounded-2xl border-2 border-purple-900/50 bg-[#111] transition-all hover:border-purple-500">
                      <img src={p.image} alt={p.name} className="h-32 w-full object-cover opacity-50 transition-all group-hover:opacity-80" referrerPolicy="no-referrer" />
                      <div className="p-4">
                        <h4 className="font-black text-white">{p.name}</h4>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-500 uppercase">Reseller Price</span>
                          <span className="font-black text-purple-500">Rp {p.prices[0]?.price.toLocaleString('id-ID')}</span>
                        </div>
                        <button 
                          onClick={() => { setSelectedProductId(p.id); setActiveTab('send'); }}
                          className="mt-4 w-full rounded-xl bg-purple-600/10 py-2 text-xs font-black uppercase tracking-widest text-purple-500 hover:bg-purple-600 hover:text-white transition-all"
                        >
                          Select Product
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Send Key Tab */}
          {activeTab === 'send' && (
            <div className="mx-auto max-w-2xl space-y-8">
              <div className="text-center">
                <h3 className="text-2xl font-black uppercase text-white">Send Product Key</h3>
                <p className="text-sm text-gray-500">Directly deliver keys to your customers</p>
              </div>

              <div className="space-y-6 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-8">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-500">Target Username</label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                      <input 
                        type="text" 
                        value={targetUser}
                        onChange={(e) => setTargetUser(e.target.value)}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] py-3 pl-10 pr-4 text-white outline-none focus:border-purple-500"
                        placeholder="Enter customer username"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-500">Select Product</label>
                    <div className="relative">
                      <Package className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                      <select 
                        value={selectedProductId}
                        onChange={(e) => setSelectedProductId(e.target.value)}
                        className="w-full appearance-none rounded-xl border-2 border-purple-900/50 bg-[#111] py-3 pl-10 pr-4 text-white outline-none focus:border-purple-500"
                      >
                        <option value="">Choose a product...</option>
                        {db?.products.map(p => (
                          <option key={p.id} value={p.id}>{p.name} (Rp {p.prices[0]?.price.toLocaleString('id-ID')})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-500">Product Key</label>
                    <div className="relative">
                      <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                      <input 
                        type="text" 
                        value={keyToSend}
                        onChange={(e) => setKeyToSend(e.target.value)}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] py-3 pl-10 pr-4 text-white outline-none focus:border-purple-500"
                        placeholder="Enter license key"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-purple-900/10 p-4 border border-purple-900/30">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-400">Transaction Cost:</span>
                    <span className="text-lg font-black text-purple-500">
                      Rp {db?.products.find(p => p.id === selectedProductId)?.prices[0]?.price.toLocaleString('id-ID') || '0'}
                    </span>
                  </div>
                </div>

                <button 
                  onClick={handleSendKey}
                  className="w-full rounded-xl bg-purple-600 py-4 font-black uppercase tracking-widest text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-purple-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <Send size={20} />
                  Confirm & Send Key
                </button>
              </div>
            </div>
          )}

          {/* Requests Tab */}
          {activeTab === 'requests' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-black uppercase text-white">User Purchase Requests</h3>
                <span className="rounded-full bg-purple-600/20 px-3 py-1 text-xs font-black text-purple-500">
                  {db?.transactions.filter(t => t.status === 'waiting').length || 0} Pending
                </span>
              </div>

              <div className="grid gap-4">
                {db?.transactions.filter(t => t.status === 'waiting').map((trx) => (
                  <div key={trx.id} className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">{trx.id}</span>
                        <h4 className="text-lg font-black text-white">{trx.productName}</h4>
                        <p className="text-xs text-gray-400">Requested by: <span className="text-purple-500 font-bold">{trx.username}</span></p>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-black text-purple-500">Rp {trx.price.toLocaleString('id-ID')}</div>
                        <div className="text-[10px] font-black text-gray-500 uppercase">Reseller Cost</div>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <input 
                        id={`fulfill-key-${trx.id}`}
                        type="text" 
                        placeholder="Enter Key to Deliver"
                        className="flex-1 rounded-xl border-2 border-purple-900/50 bg-[#111] px-4 py-2 text-sm text-white outline-none focus:border-purple-500"
                      />
                      <button 
                        onClick={() => {
                          const input = document.getElementById(`fulfill-key-${trx.id}`) as HTMLInputElement;
                          handleFulfillTransaction(trx.id, input.value);
                        }}
                        className="rounded-xl bg-green-600 px-6 py-2 text-xs font-black uppercase tracking-widest text-white hover:bg-green-500 transition-all"
                      >
                        Fulfill
                      </button>
                    </div>
                  </div>
                ))}
                {(!db?.transactions || db.transactions.filter(t => t.status === 'waiting').length === 0) && (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                    <ShoppingCart size={48} className="mb-4 opacity-20" />
                    <p className="font-bold uppercase tracking-widest">No pending requests</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Storefront Tab */}
          {activeTab === 'storefront' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-black uppercase text-white">Storefront Settings</h3>
                  <p className="text-sm text-gray-500">Customize your public reseller page</p>
                </div>
                <Link 
                  to={`/store/${user.username}`} 
                  target="_blank"
                  className="flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 text-xs font-black uppercase tracking-widest text-white hover:bg-purple-500 transition-all"
                >
                  <Store size={18} />
                  View My Store
                </Link>
              </div>

              <div className="grid gap-8 lg:grid-cols-2">
                <div className="space-y-6 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-8">
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Store Name</label>
                      <div className="relative">
                        <Type className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                        <input 
                          type="text" 
                          defaultValue={user.storeSettings?.storeName || `${user.username}'s Store`}
                          onBlur={async (e) => {
                            if (!db) return;
                            const updatedUsers = db.users.map(u => 
                              u.username === user.username 
                                ? { ...u, storeSettings: { ...(u.storeSettings || { storeLogo: "", storeDescription: "" }), storeName: e.target.value } } 
                                : u
                            );
                            await api.updateDb({ ...db, users: updatedUsers });
                            onRefresh();
                          }}
                          className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] py-3 pl-10 pr-4 text-white outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Store Logo URL</label>
                      <div className="relative">
                        <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                        <input 
                          type="text" 
                          defaultValue={user.storeSettings?.storeLogo}
                          onBlur={async (e) => {
                            if (!db) return;
                            const updatedUsers = db.users.map(u => 
                              u.username === user.username 
                                ? { ...u, storeSettings: { ...(u.storeSettings || { storeName: "", storeDescription: "" }), storeLogo: e.target.value } } 
                                : u
                            );
                            await api.updateDb({ ...db, users: updatedUsers });
                            onRefresh();
                          }}
                          className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] py-3 pl-10 pr-4 text-white outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Store Description</label>
                      <div className="relative">
                        <Info className="absolute left-3 top-4 text-gray-500" size={18} />
                        <textarea 
                          defaultValue={user.storeSettings?.storeDescription}
                          onBlur={async (e) => {
                            if (!db) return;
                            const updatedUsers = db.users.map(u => 
                              u.username === user.username 
                                ? { ...u, storeSettings: { ...(u.storeSettings || { storeName: "", storeLogo: "" }), storeDescription: e.target.value } } 
                                : u
                            );
                            await api.updateDb({ ...db, users: updatedUsers });
                            onRefresh();
                          }}
                          className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] py-3 pl-10 pr-4 text-white outline-none focus:border-purple-500 min-h-[100px]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-8">
                  <h4 className="mb-4 text-sm font-black uppercase text-gray-500 tracking-widest">Live Preview</h4>
                  <div className="overflow-hidden rounded-2xl border-2 border-purple-900/50 bg-[#111]">
                    <div className="flex items-center gap-3 border-b border-purple-900/20 bg-purple-900/10 p-4">
                      <img 
                        src={user.storeSettings?.storeLogo || "https://picsum.photos/seed/drip/200/200"} 
                        className="h-10 w-10 rounded-lg object-cover" 
                        alt="Logo"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <div className="text-sm font-black text-white uppercase">{user.storeSettings?.storeName || `${user.username}'s Store`}</div>
                        <div className="text-[10px] font-bold text-green-500 uppercase">Online</div>
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-gray-500 line-clamp-3 uppercase font-bold tracking-tight">
                        {user.storeSettings?.storeDescription || "Your store description will appear here..."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* History Tab */}
          {activeTab === 'history' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-black uppercase text-white">Reseller Logs</h3>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                  <input 
                    type="text" 
                    value={searchHistory}
                    onChange={(e) => setSearchHistory(e.target.value)}
                    placeholder="Search logs..."
                    className="rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-2 pl-10 pr-4 text-sm text-white outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid gap-4">
                {db?.resellerActions?.filter(a => 
                  a.resellerName === user.username && 
                  (a.targetUser.toLowerCase().includes(searchHistory.toLowerCase()) || 
                   a.productName.toLowerCase().includes(searchHistory.toLowerCase()))
                ).map((log) => (
                  <div key={log.id} className="flex items-center justify-between rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-xl bg-purple-600/20 flex items-center justify-center text-purple-500">
                        <CheckCircle2 size={20} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-white">{log.targetUser}</span>
                          <span className="text-[10px] bg-purple-600 text-white px-2 py-0.5 rounded uppercase font-black">Success</span>
                        </div>
                        <span className="text-xs text-gray-500">{log.productName} • {new Date(log.date).toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-purple-500">-Rp {log.price.toLocaleString('id-ID')}</div>
                      <div className="text-[10px] font-black text-gray-500 uppercase">Cost</div>
                    </div>
                  </div>
                ))}
                {(!db?.resellerActions || db.resellerActions.filter(a => a.resellerName === user.username).length === 0) && (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                    <AlertCircle size={48} className="mb-4 opacity-20" />
                    <p className="font-bold uppercase tracking-widest">No history found</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
