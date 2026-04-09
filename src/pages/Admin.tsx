import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, Trash2, Edit3, DollarSign, Tag, 
  Settings as SettingsIcon, History, LogOut, 
  Check, X, Image as ImageIcon, List, Save,
  RefreshCw, User as UserIcon, Type, ShoppingCart,
  BarChart3, Bell, ShieldAlert, ShieldCheck,
  UserMinus, UserPlus, Search, TrendingUp,
  Users, Package, CreditCard, Key,
  Star, Download, Zap, Award, Clock, Percent
} from "lucide-react";
import { User, DatabaseSchema, Product, Promo, Transaction, Settings, PriceOption, ResellerTier, FlashSale } from "../types";
import { api } from "../services/api";
import { cn } from "../lib/utils";
import Swal from "sweetalert2";

interface AdminProps {
  user: User;
  db: DatabaseSchema | null;
  onRefresh: () => void;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
}

export default function Admin({ user, db, onRefresh, onLogout, onUpdateUser }: AdminProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'promos' | 'transactions' | 'settings' | 'users' | 'analytics' | 'notifications' | 'resellers' | 'flashsales'>('analytics');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [userSearch, setUserSearch] = useState("");
  
  // Flash Sale Form State
  const [newFlashSale, setNewFlashSale] = useState<Partial<FlashSale>>({
    productId: "", discountPercent: 10, endTime: "", isActive: true
  });
  
  // Notification Form State
  const [newNotif, setNewNotif] = useState({ title: "", message: "", type: 'info' as 'info' | 'success' | 'warning' });
  const [newReseller, setNewReseller] = useState({ username: "", password: "" });
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: "", image: "", description: "", features: [""], prices: [{ days: "1 Day", price: 1 }], status: 'UNDETECTED', downloadLink: "", autoDelivery: false, stock: []
  });

  const handleAddPriceOption = (isEdit: boolean = false) => {
    if (isEdit && editingProduct) {
      setEditingProduct({ ...editingProduct, prices: [...editingProduct.prices, { days: "1 Day", price: 1 }] });
    } else {
      setNewProduct({ ...newProduct, prices: [...(newProduct.prices || []), { days: "1 Day", price: 1 }] });
    }
  };

  const handleRemovePriceOption = (index: number, isEdit: boolean = false) => {
    if (isEdit && editingProduct) {
      setEditingProduct({ ...editingProduct, prices: editingProduct.prices.filter((_, i) => i !== index) });
    } else {
      setNewProduct({ ...newProduct, prices: newProduct.prices?.filter((_, i) => i !== index) });
    }
  };

  const handleUpdatePriceOption = (index: number, field: keyof PriceOption, value: any, isEdit: boolean = false) => {
    if (isEdit && editingProduct) {
      const updatedPrices = [...editingProduct.prices];
      updatedPrices[index] = { ...updatedPrices[index], [field]: value };
      setEditingProduct({ ...editingProduct, prices: updatedPrices });
    } else {
      const updatedPrices = [...(newProduct.prices || [])];
      updatedPrices[index] = { ...updatedPrices[index], [field]: value };
      setNewProduct({ ...newProduct, prices: updatedPrices });
    }
  };

  const handleUpdateProduct = async () => {
    if (!db || !editingProduct) return;
    try {
      const updatedProducts = db.products.map(p => p.id === editingProduct.id ? editingProduct : p);
      await api.updateDb({ ...db, products: updatedProducts });
      onRefresh();
      setEditingProduct(null);
      Swal.fire({ icon: 'success', title: 'Product Updated', background: '#1a1a1a', color: '#fff' });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', background: '#1a1a1a', color: '#fff' });
    }
  };

  // Promo Form State
  const [newPromo, setNewPromo] = useState<Partial<Promo>>({
    code: "", percent: 0, maxUsage: 10
  });

  // Balance Form State
  const [targetUser, setTargetUser] = useState("");
  const [amount, setAmount] = useState<number | "">(0);

  const handleAddProduct = async () => {
    if (!db || !newProduct.name) return;
    const product: Product = {
      id: Date.now().toString(),
      name: newProduct.name!,
      image: newProduct.image || "https://picsum.photos/seed/drip/400/200",
      description: newProduct.description || "",
      features: newProduct.features?.filter(f => f !== "") || [],
      prices: newProduct.prices || [],
      status: (newProduct.status as any) || 'UNDETECTED',
      autoDelivery: newProduct.autoDelivery || false,
      stock: newProduct.stock || []
    };

    try {
      await api.updateDb({ ...db, products: [...db.products, product] });
      onRefresh();
      setNewProduct({ name: "", image: "", description: "", features: [""], prices: [{ days: "1 Day", price: 1 }] });
      Swal.fire({ icon: 'success', title: 'Product Added', background: '#1a1a1a', color: '#fff' });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', background: '#1a1a1a', color: '#fff' });
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!db) return;
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#9333ea',
      cancelButtonColor: '#ef4444',
      confirmButtonText: 'Yes, delete it!',
      background: '#1a1a1a',
      color: '#fff'
    });

    if (result.isConfirmed) {
      await api.updateDb({ ...db, products: db.products.filter(p => p.id !== id) });
      onRefresh();
    }
  };

  const handleAddPromo = async () => {
    if (!db || !newPromo.code) return;
    const promo: Promo = {
      code: newPromo.code.toUpperCase(),
      percent: newPromo.percent || 0,
      maxUsage: newPromo.maxUsage || 0,
      usedCount: 0,
      usedBy: []
    };

    try {
      await api.updateDb({ ...db, promos: [...db.promos, promo] });
      onRefresh();
      setNewPromo({ code: "", percent: 0, maxUsage: 10 });
      Swal.fire({ icon: 'success', title: 'Promo Added', background: '#1a1a1a', color: '#fff' });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', background: '#1a1a1a', color: '#fff' });
    }
  };

  const handleAddBalance = async () => {
    if (!db || !targetUser) return;
    const userToUpdate = db.users.find(u => u.username === targetUser);
    if (!userToUpdate) {
      Swal.fire({ icon: 'error', title: 'User Not Found', background: '#1a1a1a', color: '#fff' });
      return;
    }

    try {
      const updatedUsers = db.users.map(u => 
        u.username === targetUser ? { ...u, balance: Number(u.balance) + Number(amount) } : u
      );
      await api.updateDb({ ...db, users: updatedUsers });
      onRefresh();
      setTargetUser("");
      setAmount(0);
      Swal.fire({ icon: 'success', title: 'Balance Added', background: '#1a1a1a', color: '#fff' });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', background: '#1a1a1a', color: '#fff' });
    }
  };

  const handleProcessTransaction = async (id: string, status: 'approved' | 'rejected', keysString: string = "") => {
    if (!db) return;
    const keys = keysString.split(",").map(k => k.trim()).filter(k => k !== "");
    
    try {
      const updatedTransactions = db.transactions.map(t => 
        t.id === id ? { ...t, status, keys: status === 'approved' ? keys : [] } : t
      );
      await api.updateDb({ ...db, transactions: updatedTransactions });
      onRefresh();
      Swal.fire({ icon: 'success', title: `Transaction ${status}`, background: '#1a1a1a', color: '#fff' });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', background: '#1a1a1a', color: '#fff' });
    }
  };

  const handleToggleSettings = async (key: keyof Settings) => {
    if (!db) return;
    const updatedSettings = { ...db.settings, [key]: !db.settings[key] };
    await api.updateDb({ ...db, settings: updatedSettings });
    onRefresh();
  };

  const handleUpdateRunningText = async (text: string) => {
    if (!db) return;
    await api.updateDb({ ...db, settings: { ...db.settings, runningText: text } });
    onRefresh();
  };

  const handleAddNotif = async () => {
    if (!db || !newNotif.title) return;
    const notif = {
      id: Date.now().toString(),
      ...newNotif,
      date: new Date().toISOString()
    };
    await api.updateDb({ ...db, notifications: [notif, ...(db.notifications || [])] });
    setNewNotif({ title: "", message: "", type: 'info' });
    onRefresh();
    Swal.fire({ icon: 'success', title: 'Notification Sent', background: '#1a1a1a', color: '#fff' });
  };

  const handleDeleteNotif = async (id: string) => {
    if (!db) return;
    await api.updateDb({ ...db, notifications: db.notifications.filter(n => n.id !== id) });
    onRefresh();
  };

  const handleToggleUserBan = async (username: string) => {
    if (!db) return;
    const updatedUsers = db.users.map(u => 
      u.username === username ? { ...u, isBanned: !u.isBanned } : u
    );
    await api.updateDb({ ...db, users: updatedUsers });
    onRefresh();
    Swal.fire({ 
      icon: 'info', 
      title: 'User Status Updated', 
      background: '#1a1a1a', 
      color: '#fff' 
    });
  };

  const handleToggleReseller = async (username: string) => {
    if (!db) return;
    const userToUpdate = db.users.find(u => u.username === username);
    if (!userToUpdate) return;

    const newRole = (userToUpdate.role === 'reseller' ? 'user' : 'reseller') as 'user' | 'reseller';
    const updatedUsers = db.users.map(u => 
      u.username === username ? { ...u, role: newRole } : u
    );

    await api.updateDb({ ...db, users: updatedUsers });
    onRefresh();
    Swal.fire({ 
      icon: 'success', 
      title: `User ${newRole === 'reseller' ? 'Promoted to Reseller' : 'Demoted to User'}`, 
      background: '#1a1a1a', 
      color: '#fff' 
    });
  };

  const handleAddFlashSale = async () => {
    if (!db || !newFlashSale.productId || !newFlashSale.endTime) return;
    const sale: FlashSale = {
      id: Date.now().toString(),
      productId: newFlashSale.productId!,
      discountPercent: newFlashSale.discountPercent || 10,
      endTime: new Date(newFlashSale.endTime!).toISOString(),
      isActive: true
    };
    await api.updateDb({ ...db, flashSales: [...(db.flashSales || []), sale] });
    onRefresh();
    setNewFlashSale({ productId: "", discountPercent: 10, endTime: "", isActive: true });
    Swal.fire({ icon: 'success', title: 'Flash Sale Created!', background: '#1a1a1a', color: '#fff' });
  };

  const handleDeleteFlashSale = async (id: string) => {
    if (!db) return;
    await api.updateDb({ ...db, flashSales: db.flashSales.filter(s => s.id !== id) });
    onRefresh();
  };

  const handleUpdateResellerTier = async (username: string, tier: ResellerTier) => {
    if (!db) return;
    const updatedUsers = db.users.map(u => u.username === username ? { ...u, resellerTier: tier } : u);
    await api.updateDb({ ...db, users: updatedUsers });
    onRefresh();
    Swal.fire({ icon: 'success', title: 'Tier Updated', background: '#1a1a1a', color: '#fff' });
  };

  const handleUpdateResellerDiscount = async (tier: ResellerTier, discount: number) => {
    if (!db) return;
    const currentDiscounts = db.settings.resellerDiscounts || { Silver: 5, Gold: 10, Platinum: 15 };
    const updatedSettings = {
      ...db.settings,
      resellerDiscounts: { ...currentDiscounts, [tier]: discount }
    };
    await api.updateDb({ ...db, settings: updatedSettings });
    onRefresh();
  };

  const handleCreateReseller = async () => {
    if (!db || !newReseller.username || !newReseller.password) {
      Swal.fire({ icon: 'error', title: 'Missing Fields', background: '#1a1a1a', color: '#fff' });
      return;
    }

    if (db.users.find(u => u.username === newReseller.username)) {
      Swal.fire({ icon: 'error', title: 'Username Exists', background: '#1a1a1a', color: '#fff' });
      return;
    }

    const newUser: User = {
      username: newReseller.username,
      password: newReseller.password,
      balance: 0,
      role: 'reseller',
      createdAt: new Date().toISOString()
    };

    try {
      await api.updateDb({ ...db, users: [...db.users, newUser] });
      onRefresh();
      setNewReseller({ username: "", password: "" });
      Swal.fire({ icon: 'success', title: 'Reseller Created!', background: '#1a1a1a', color: '#fff' });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Failed to create reseller', background: '#1a1a1a', color: '#fff' });
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Admin Header */}
      <header className="border-b-4 border-purple-600 bg-[#111] px-4 py-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-purple-600 p-3 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <SettingsIcon size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tighter text-white">Admin Panel</h1>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Drip Client Management</p>
            </div>
          </div>
          <button onClick={onLogout} className="flex items-center gap-2 rounded-xl border-2 border-red-600/50 bg-red-600/10 px-4 py-2 text-sm font-black uppercase tracking-widest text-red-500 hover:bg-red-600 hover:text-white">
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 md:p-8">
        {/* Tabs */}
        <div className="mb-8 flex flex-wrap gap-2">
          {[
            { id: 'analytics', label: 'Stats', icon: BarChart3 },
            { id: 'products', label: 'Products', icon: ShoppingCart },
            { id: 'promos', label: 'Promos', icon: Tag },
            { id: 'transactions', label: 'Transactions', icon: History },
            { id: 'users', label: 'Users', icon: UserIcon },
            { id: 'resellers', label: 'Resellers', icon: ShieldCheck },
            { id: 'flashsales', label: 'Flash Sales', icon: Zap },
            { id: 'notifications', label: 'Notif', icon: Bell },
            { id: 'settings', label: 'Settings', icon: SettingsIcon },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 rounded-xl border-2 px-6 py-3 font-black uppercase tracking-widest transition-all ${
                activeTab === tab.id 
                ? 'border-purple-600 bg-purple-600 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]' 
                : 'border-purple-900/50 bg-[#111] text-gray-400 hover:border-purple-500'
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="rounded-3xl border-4 border-purple-600 bg-[#111] p-6 shadow-[10px_10px_0px_0px_rgba(147,51,234,0.2)]">
          
          {/* Analytics Tab */}
          {activeTab === 'analytics' && db && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Revenue', value: `Rp ${db.transactions.filter(t => t.status === 'approved').reduce((acc, t) => acc + t.price, 0).toLocaleString('id-ID')}`, icon: TrendingUp, color: 'text-green-500' },
                  { label: 'Total Users', value: db.users.length, icon: Users, color: 'text-blue-500' },
                  { label: 'Total Resellers', value: db.users.filter(u => u.role === 'reseller').length, icon: ShieldCheck, color: 'text-purple-500' },
                  { label: 'Pending Orders', value: db.transactions.filter(t => t.status === 'waiting').length, icon: RefreshCw, color: 'text-yellow-500' },
                ].map((stat, i) => (
                  <div key={i} className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                    <div className="mb-2 flex items-center justify-between">
                      <stat.icon className={stat.color} size={24} />
                      <span className="text-[10px] font-black uppercase text-gray-500 tracking-widest">Live</span>
                    </div>
                    <div className="text-2xl font-black text-white">{stat.value}</div>
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-widest">{stat.label}</div>
                  </div>
                ))}
              </div>

              <div className="grid gap-8 lg:grid-cols-2">
                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white flex items-center gap-2">
                    <History size={20} className="text-purple-500" />
                    Recent Activity
                  </h3>
                  <div className="space-y-4">
                    {db.transactions.slice(0, 5).map((t, i) => (
                      <div key={i} className="flex items-center justify-between border-b border-purple-900/20 pb-4 last:border-0 last:pb-0">
                        <div>
                          <div className="font-bold text-white">{t.username}</div>
                          <div className="text-xs text-gray-500">{t.productName} - {t.plan}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-black text-purple-500">Rp {t.price.toLocaleString('id-ID')}</div>
                          <div className={cn("text-[10px] font-black uppercase", t.status === 'approved' ? 'text-green-500' : t.status === 'rejected' ? 'text-red-500' : 'text-yellow-500')}>
                            {t.status}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white flex items-center gap-2">
                    <ShoppingCart size={20} className="text-purple-500" />
                    Top Products
                  </h3>
                  <div className="space-y-4">
                    {db.products.map((p, i) => {
                      const sales = db.transactions.filter(t => t.productName === p.name && t.status === 'approved').length;
                      return (
                        <div key={i} className="flex items-center gap-4">
                          <img src={p.image} alt="" className="h-12 w-12 rounded-lg object-cover border-2 border-purple-900/50" referrerPolicy="no-referrer" />
                          <div className="flex-1">
                            <div className="font-bold text-white">{p.name}</div>
                            <div className="h-2 w-full rounded-full bg-purple-900/20 overflow-hidden mt-1">
                              <div 
                                className="h-full bg-purple-600" 
                                style={{ width: `${Math.min(100, (sales / (db.transactions.length || 1)) * 100)}%` }} 
                              />
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-black text-white">{sales}</div>
                            <div className="text-[10px] font-black uppercase text-gray-500">Sales</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Products Tab */}
          {activeTab === 'products' && (
            <div className="space-y-8">
              <div className="grid gap-8 lg:grid-cols-2">
                {/* Add Product Form */}
                <div className="space-y-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="text-xl font-black uppercase text-white">Add New Product</h3>
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Product Name</label>
                      <input 
                        type="text" 
                        value={newProduct.name || ""}
                        onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="e.g. Drip Android Cheat"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Image URL</label>
                      <input 
                        type="text" 
                        value={newProduct.image || ""}
                        onChange={(e) => setNewProduct({...newProduct, image: e.target.value})}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Download Link</label>
                      <input 
                        type="text" 
                        value={newProduct.downloadLink || ""}
                        onChange={(e) => setNewProduct({...newProduct, downloadLink: e.target.value})}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Description</label>
                      <textarea 
                        value={newProduct.description || ""}
                        onChange={(e) => setNewProduct({...newProduct, description: e.target.value})}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="Product description..."
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black uppercase text-gray-500">Features</label>
                        <button onClick={() => setNewProduct({...newProduct, features: [...(newProduct.features || []), ""]})} className="text-purple-500 hover:text-purple-400"><Plus size={16} /></button>
                      </div>
                      {newProduct.features?.map((f, idx) => (
                        <div key={idx} className="flex gap-2">
                          <input 
                            type="text" 
                            value={f}
                            onChange={(e) => {
                              const updatedFeatures = [...(newProduct.features || [])];
                              updatedFeatures[idx] = e.target.value;
                              setNewProduct({...newProduct, features: updatedFeatures});
                            }}
                            className="flex-1 rounded-xl border-2 border-purple-900/50 bg-[#111] p-2 text-xs text-white outline-none focus:border-purple-500"
                            placeholder="Feature..."
                          />
                          {idx > 0 && (
                            <button onClick={() => setNewProduct({...newProduct, features: newProduct.features?.filter((_, i) => i !== idx)})} className="text-red-500"><X size={16} /></button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black uppercase text-gray-500">Price Plans</label>
                        <button onClick={() => handleAddPriceOption(false)} className="text-purple-500 hover:text-purple-400"><Plus size={16} /></button>
                      </div>
                      {newProduct.prices?.map((p, idx) => (
                        <div key={idx} className="flex gap-2">
                          <input 
                            type="text" 
                            value={p.days}
                            onChange={(e) => handleUpdatePriceOption(idx, 'days', e.target.value, false)}
                            className="flex-1 rounded-xl border-2 border-purple-900/50 bg-[#111] p-2 text-xs text-white outline-none focus:border-purple-500"
                            placeholder="e.g. 1 Day"
                          />
                          <input 
                            type="number" 
                            value={p.price}
                            onChange={(e) => handleUpdatePriceOption(idx, 'price', parseFloat(e.target.value), false)}
                            className="w-24 rounded-xl border-2 border-purple-900/50 bg-[#111] p-2 text-xs text-white outline-none focus:border-purple-500"
                            placeholder="Price"
                          />
                          {idx > 0 && (
                            <button onClick={() => handleRemovePriceOption(idx, false)} className="text-red-500"><X size={16} /></button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Security Status</label>
                      <select 
                        value={newProduct.status}
                        onChange={(e) => setNewProduct({...newProduct, status: e.target.value as any})}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                      >
                        <option value="UNDETECTED">UNDETECTED</option>
                        <option value="TESTING">TESTING</option>
                        <option value="UPDATING">UPDATING</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border-2 border-purple-900/50 bg-[#111] p-3">
                      <div>
                        <span className="block text-xs font-black text-white uppercase">Auto Delivery</span>
                        <span className="text-[10px] text-gray-500">Deliver keys automatically</span>
                      </div>
                      <button 
                        onClick={() => setNewProduct({...newProduct, autoDelivery: !newProduct.autoDelivery})}
                        className={cn(
                          "relative h-6 w-10 rounded-full transition-colors",
                          newProduct.autoDelivery ? "bg-purple-600" : "bg-gray-800"
                        )}
                      >
                        <motion.div 
                          animate={{ x: newProduct.autoDelivery ? 18 : 2 }}
                          className="h-4 w-4 rounded-full bg-white"
                        />
                      </button>
                    </div>

                    {newProduct.autoDelivery && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-gray-500">Stock Keys (Comma separated)</label>
                        <textarea 
                          value={newProduct.stock?.join(", ")}
                          onChange={(e) => setNewProduct({...newProduct, stock: e.target.value.split(",").map(s => s.trim()).filter(s => s !== "")})}
                          className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-xs text-white outline-none focus:border-purple-500"
                          placeholder="KEY1, KEY2, KEY3..."
                        />
                      </div>
                    )}

                    <button 
                      onClick={handleAddProduct}
                      className="w-full rounded-xl bg-purple-600 py-3 font-black uppercase tracking-widest text-white hover:bg-purple-500"
                    >
                      Add Product
                    </button>
                  </div>
                </div>

                {/* Product List */}
                <div className="space-y-4">
                  <h3 className="text-xl font-black uppercase text-white">Current Products</h3>
                  <div className="grid gap-4">
                    {db?.products.map((p) => (
                      <div key={p.id} className="flex items-center justify-between rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                        <div className="flex items-center gap-4">
                          <img src={p.image} className="h-12 w-12 rounded-lg object-cover" />
                          <div>
                            <span className="block font-black text-white">{p.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500">{p.prices.length} Plans</span>
                              <span className={cn(
                                "text-[10px] font-black px-2 py-0.5 rounded border",
                                p.status === 'UNDETECTED' ? 'text-green-500 border-green-500/20' :
                                p.status === 'TESTING' ? 'text-yellow-500 border-yellow-500/20' :
                                p.status === 'UPDATING' ? 'text-blue-500 border-blue-500/20' :
                                'text-red-500 border-red-500/20'
                              )}>
                                {p.status}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setEditingProduct(p)}
                            className="rounded-lg bg-purple-600/20 p-2 text-purple-500 hover:bg-purple-600 hover:text-white"
                          >
                            <Edit3 size={18} />
                          </button>
                          <button 
                            onClick={() => handleDeleteProduct(p.id)}
                            className="rounded-lg bg-red-600/20 p-2 text-red-500 hover:bg-red-600 hover:text-white"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Edit Product Modal */}
              <AnimatePresence>
                {editingProduct && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border-4 border-purple-600 bg-[#111] p-8 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
                    >
                      <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Edit Product</h2>
                        <button onClick={() => setEditingProduct(null)} className="text-gray-500 hover:text-white"><X size={24} /></button>
                      </div>

                      <div className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-gray-500">Name</label>
                            <input 
                              type="text" 
                              value={editingProduct.name || ""}
                              onChange={(e) => setEditingProduct({...editingProduct, name: e.target.value})}
                              className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-gray-500">Security Status</label>
                            <select 
                              value={editingProduct.status || "UNDETECTED"}
                              onChange={(e) => setEditingProduct({...editingProduct, status: e.target.value as any})}
                              className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                            >
                              <option value="UNDETECTED">UNDETECTED</option>
                              <option value="TESTING">TESTING</option>
                              <option value="UPDATING">UPDATING</option>
                              <option value="MAINTENANCE">MAINTENANCE</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-gray-500">Image URL</label>
                            <input 
                              type="text" 
                              value={editingProduct.image || ""}
                              onChange={(e) => setEditingProduct({...editingProduct, image: e.target.value})}
                              className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-gray-500">Download Link</label>
                            <input 
                              type="text" 
                              value={editingProduct.downloadLink || ""}
                              onChange={(e) => setEditingProduct({...editingProduct, downloadLink: e.target.value})}
                              className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase text-gray-500">Description</label>
                          <textarea 
                            value={editingProduct.description || ""}
                            onChange={(e) => setEditingProduct({...editingProduct, description: e.target.value})}
                            className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] font-black uppercase text-gray-500">Features</label>
                            <button onClick={() => setEditingProduct({...editingProduct, features: [...editingProduct.features, ""]})} className="text-purple-500 hover:text-purple-400"><Plus size={16} /></button>
                          </div>
                          {editingProduct.features.map((f, idx) => (
                            <div key={idx} className="flex gap-2">
                              <input 
                                type="text" 
                                value={f}
                                onChange={(e) => {
                                  const updatedFeatures = [...editingProduct.features];
                                  updatedFeatures[idx] = e.target.value;
                                  setEditingProduct({...editingProduct, features: updatedFeatures});
                                }}
                                className="flex-1 rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-2 text-xs text-white outline-none focus:border-purple-500"
                                placeholder="Feature..."
                              />
                              {idx > 0 && (
                                <button onClick={() => setEditingProduct({...editingProduct, features: editingProduct.features.filter((_, i) => i !== idx)})} className="text-red-500"><X size={16} /></button>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] font-black uppercase text-gray-500">Price Plans</label>
                            <button onClick={() => handleAddPriceOption(true)} className="text-purple-500 hover:text-purple-400"><Plus size={16} /></button>
                          </div>
                          {editingProduct.prices.map((p, idx) => (
                            <div key={idx} className="flex gap-2">
                              <input 
                                type="text" 
                                value={p.days}
                                onChange={(e) => handleUpdatePriceOption(idx, 'days', e.target.value, true)}
                                className="flex-1 rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-2 text-xs text-white outline-none focus:border-purple-500"
                              />
                              <input 
                                type="number" 
                                value={p.price}
                                onChange={(e) => handleUpdatePriceOption(idx, 'price', parseFloat(e.target.value), true)}
                                className="w-24 rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-2 text-xs text-white outline-none focus:border-purple-500"
                              />
                              {idx > 0 && (
                                <button onClick={() => handleRemovePriceOption(idx, true)} className="text-red-500"><X size={16} /></button>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3">
                          <div>
                            <span className="block text-xs font-black text-white uppercase">Auto Delivery</span>
                            <span className="text-[10px] text-gray-500">Deliver keys automatically</span>
                          </div>
                          <button 
                            onClick={() => setEditingProduct({...editingProduct, autoDelivery: !editingProduct.autoDelivery})}
                            className={cn(
                              "relative h-6 w-10 rounded-full transition-colors",
                              editingProduct.autoDelivery ? "bg-purple-600" : "bg-gray-800"
                            )}
                          >
                            <motion.div 
                              animate={{ x: editingProduct.autoDelivery ? 18 : 2 }}
                              className="h-4 w-4 rounded-full bg-white"
                            />
                          </button>
                        </div>

                        {editingProduct.autoDelivery && (
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-gray-500">Stock Keys (Comma separated)</label>
                            <textarea 
                              value={editingProduct.stock?.join(", ") || ""}
                              onChange={(e) => setEditingProduct({...editingProduct, stock: e.target.value.split(",").map(s => s.trim()).filter(s => s !== "")})}
                              className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-xs text-white outline-none focus:border-purple-500"
                              placeholder="KEY1, KEY2, KEY3..."
                            />
                          </div>
                        )}

                        <button 
                          onClick={handleUpdateProduct}
                          className="w-full rounded-xl bg-purple-600 py-4 font-black uppercase tracking-widest text-white hover:bg-purple-500"
                        >
                          Save Changes
                        </button>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Promos Tab */}
          {activeTab === 'promos' && (
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="space-y-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                <h3 className="text-xl font-black uppercase text-white">Add New Promo Code</h3>
                <div className="space-y-4">
                  <input 
                    type="text" 
                    value={newPromo.code || ""}
                    onChange={(e) => setNewPromo({...newPromo, code: e.target.value})}
                    className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                    placeholder="CODE NAME"
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <input 
                      type="number" 
                      value={newPromo.percent ?? ""}
                      onChange={(e) => setNewPromo({...newPromo, percent: e.target.value === "" ? 0 : parseInt(e.target.value)})}
                      className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                      placeholder="Percent %"
                    />
                    <input 
                      type="number" 
                      value={newPromo.maxUsage ?? ""}
                      onChange={(e) => setNewPromo({...newPromo, maxUsage: e.target.value === "" ? 0 : parseInt(e.target.value)})}
                      className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                      placeholder="Max Usage"
                    />
                  </div>
                  <button 
                    onClick={handleAddPromo}
                    className="w-full rounded-xl bg-purple-600 py-3 font-black uppercase tracking-widest text-white hover:bg-purple-500"
                  >
                    Add Promo
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-black uppercase text-white">Active Promos</h3>
                <div className="grid gap-4">
                  {db?.promos.map((p, idx) => (
                    <div key={idx} className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-purple-500">{p.code}</span>
                        <span className="rounded-lg bg-purple-900/30 px-2 py-1 text-xs font-bold text-white">{p.percent}% OFF</span>
                      </div>
                      <div className="mt-2 text-xs text-gray-500">
                        Usage: {p.usedCount} / {p.maxUsage}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Transactions Tab */}
          {activeTab === 'transactions' && (
            <div className="space-y-4">
              <h3 className="text-xl font-black uppercase text-white">Transaction Logs</h3>
              <div className="grid gap-4">
                {db?.transactions.map((trx) => (
                  <div key={trx.id} className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white">
                          <UserIcon size={20} />
                        </div>
                        <div>
                          <span className="block font-black text-white">{trx.username}</span>
                          <span className="text-xs text-gray-500">{trx.id}</span>
                        </div>
                      </div>
                      <span className={cn(
                        "rounded-lg px-3 py-1 text-xs font-black uppercase tracking-widest",
                        trx.status === 'approved' ? 'bg-green-600 text-white' : 
                        trx.status === 'rejected' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-white'
                      )}>
                        {trx.status}
                      </span>
                    </div>
                    
                    <div className="mb-6 grid gap-4 rounded-xl bg-[#111] p-4 md:grid-cols-3">
                      <div>
                        <span className="text-[10px] font-black uppercase text-gray-500">Product</span>
                        <span className="block font-bold text-white">{trx.productName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-black uppercase text-gray-500">Plan</span>
                        <span className="block font-bold text-white">{trx.plan}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-black uppercase text-gray-500">Price</span>
                        <span className="block font-bold text-purple-500">Rp {trx.price.toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    {trx.status === 'waiting' && (
                      <div className="flex flex-col gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase text-gray-500">Keys (Comma separated)</label>
                          <input 
                            id={`keys-${trx.id}`}
                            type="text" 
                            className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                            placeholder="KEY1, KEY2, KEY3"
                          />
                        </div>
                        <div className="flex gap-3">
                          <button 
                            onClick={() => {
                              const input = document.getElementById(`keys-${trx.id}`) as HTMLInputElement;
                              handleProcessTransaction(trx.id, 'approved', input.value);
                            }}
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 py-3 font-black uppercase tracking-widest text-white hover:bg-green-500"
                          >
                            <Check size={18} /> Approve
                          </button>
                          <button 
                            onClick={() => handleProcessTransaction(trx.id, 'rejected')}
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 py-3 font-black uppercase tracking-widest text-white hover:bg-red-500"
                          >
                            <X size={18} /> Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="space-y-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                <h3 className="text-xl font-black uppercase text-white">Add Balance to User</h3>
                <div className="space-y-4">
                  <input 
                    type="text" 
                    value={targetUser}
                    onChange={(e) => setTargetUser(e.target.value)}
                    className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                    placeholder="Username"
                  />
                  <input 
                    type="number" 
                    value={amount === "" ? "" : amount}
                    onChange={(e) => setAmount(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                    placeholder="Amount (Rp)"
                  />
                  <button 
                    onClick={handleAddBalance}
                    className="w-full rounded-xl bg-purple-600 py-3 font-black uppercase tracking-widest text-white hover:bg-purple-500"
                  >
                    Transfer Balance
                  </button>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black uppercase text-white">User Management</h3>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                    <input 
                      type="text" 
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search users..."
                      className="rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-2 pl-10 pr-4 text-sm text-white outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
                <div className="grid gap-4">
                  {db?.users.filter(u => u.username.toLowerCase().includes(userSearch.toLowerCase())).map((u, idx) => (
                    <div key={idx} className="flex items-center justify-between rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                      <div className="flex items-center gap-4">
                        <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center text-white", u.isBanned ? "bg-red-600" : "bg-purple-600")}>
                          {u.isBanned ? <ShieldAlert size={20} /> : <UserIcon size={20} />}
                        </div>
                        <div>
                          <span className="block font-black text-white">{u.username}</span>
                          <span className="text-xs text-gray-500 uppercase font-bold tracking-widest">{u.role}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <div className="flex items-center gap-1 text-purple-500 font-black">
                            <span className="text-[10px]">Rp</span>
                            {u.balance.toLocaleString('id-ID')}
                          </div>
                          <div className="text-[10px] text-gray-500 uppercase font-black">Balance</div>
                        </div>
                        <button 
                          onClick={() => handleToggleReseller(u.username)}
                          className={cn(
                            "rounded-lg p-2 transition-all",
                            u.role === 'reseller' ? "bg-purple-600 text-white" : "bg-purple-600/10 text-purple-500 hover:bg-purple-600 hover:text-white"
                          )}
                          title={u.role === 'reseller' ? "Demote Reseller" : "Promote to Reseller"}
                        >
                          <ShieldCheck size={18} />
                        </button>
                        <button 
                          onClick={() => handleToggleUserBan(u.username)}
                          className={cn(
                            "rounded-lg p-2 transition-all",
                            u.isBanned ? "bg-green-600/10 text-green-500 hover:bg-green-600 hover:text-white" : "bg-red-600/10 text-red-500 hover:bg-red-600 hover:text-white"
                          )}
                          title={u.isBanned ? "Unban User" : "Ban User"}
                        >
                          {u.isBanned ? <UserPlus size={18} /> : <UserMinus size={18} />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Resellers Tab */}
          {activeTab === 'resellers' && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Resellers', value: db?.users.filter(u => u.role === 'reseller').length || 0, icon: ShieldCheck, color: 'text-purple-500' },
                  { label: 'Reseller Sales', value: db?.resellerActions?.length || 0, icon: TrendingUp, color: 'text-green-500' },
                  { label: 'Reseller Revenue', value: `Rp ${db?.resellerActions?.reduce((acc, a) => acc + a.price, 0).toLocaleString('id-ID') || '0'}`, icon: DollarSign, color: 'text-blue-500' },
                  { label: 'Active Keys', value: db?.transactions.filter(t => t.id.startsWith('TRX-RES-')).length || 0, icon: Key, color: 'text-yellow-500' },
                ].map((stat, i) => (
                  <div key={i} className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                    <div className="mb-2 flex items-center justify-between">
                      <stat.icon className={stat.color} size={24} />
                    </div>
                    <div className="text-2xl font-black text-white">{stat.value}</div>
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-widest">{stat.label}</div>
                  </div>
                ))}
              </div>

              <div className="grid gap-8 lg:grid-cols-2">
                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white flex items-center gap-2">
                    <UserPlus size={20} className="text-purple-500" />
                    Create Reseller Account
                  </h3>
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Username</label>
                      <input 
                        type="text" 
                        value={newReseller.username}
                        onChange={(e) => setNewReseller({ ...newReseller, username: e.target.value })}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="Reseller Username"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Password</label>
                      <input 
                        type="password" 
                        value={newReseller.password}
                        onChange={(e) => setNewReseller({ ...newReseller, password: e.target.value })}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="Reseller Password"
                      />
                    </div>
                    <button 
                      onClick={handleCreateReseller}
                      className="w-full rounded-xl bg-purple-600 py-3 font-black uppercase tracking-widest text-white hover:bg-purple-500 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                    >
                      Create Reseller
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white flex items-center gap-2">
                    <Percent size={20} className="text-purple-500" />
                    Reseller Tier Discounts
                  </h3>
                  <div className="space-y-4">
                    {(['Silver', 'Gold', 'Platinum'] as ResellerTier[]).map((tier) => (
                      <div key={tier} className="flex items-center justify-between">
                        <span className="font-bold text-white uppercase tracking-widest">{tier}</span>
                        <div className="flex items-center gap-2">
                          <input 
                            type="number" 
                            value={db?.settings.resellerDiscounts?.[tier] || 0}
                            onChange={(e) => handleUpdateResellerDiscount(tier, parseInt(e.target.value))}
                            className="w-20 rounded-lg border border-purple-900/50 bg-[#111] p-2 text-center text-xs text-white outline-none focus:border-purple-500"
                          />
                          <span className="text-xs font-bold text-gray-500">%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white flex items-center gap-2">
                    <Users size={20} className="text-purple-500" />
                    Reseller List
                  </h3>
                  <div className="space-y-4">
                    {db?.users.filter(u => u.role === 'reseller').map((u, i) => (
                      <div key={i} className="flex flex-col gap-3 border-b border-purple-900/20 pb-4 last:border-0 last:pb-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-purple-600 flex items-center justify-center text-white">
                              <ShieldCheck size={20} />
                            </div>
                            <div>
                              <div className="font-bold text-white">{u.username}</div>
                              <div className="text-xs text-gray-500">Balance: Rp {u.balance.toLocaleString('id-ID')}</div>
                            </div>
                          </div>
                          <button 
                            onClick={() => handleToggleReseller(u.username)}
                            className="rounded-lg bg-red-600/10 px-3 py-1 text-[10px] font-black uppercase text-red-500 hover:bg-red-600 hover:text-white transition-all"
                          >
                            Demote
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          {(['Silver', 'Gold', 'Platinum'] as ResellerTier[]).map((tier) => (
                            <button
                              key={tier}
                              onClick={() => handleUpdateResellerTier(u.username, tier)}
                              className={cn(
                                "flex-1 rounded-lg border-2 py-1 text-[10px] font-black uppercase transition-all",
                                u.resellerTier === tier 
                                  ? "border-purple-600 bg-purple-600 text-white" 
                                  : "border-purple-900/30 bg-[#111] text-gray-500 hover:border-purple-500"
                              )}
                            >
                              {tier}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {db?.users.filter(u => u.role === 'reseller').length === 0 && (
                      <p className="text-center text-sm text-gray-500 py-4">No resellers found</p>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white flex items-center gap-2">
                    <History size={20} className="text-purple-500" />
                    Recent Reseller Activity
                  </h3>
                  <div className="space-y-4">
                    {db?.resellerActions?.slice(0, 5).map((a, i) => (
                      <div key={i} className="flex items-center justify-between border-b border-purple-900/20 pb-4 last:border-0 last:pb-0">
                        <div>
                          <div className="font-bold text-white">{a.resellerName} → {a.targetUser}</div>
                          <div className="text-xs text-gray-500">{a.productName}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-black text-purple-500">Rp {a.price.toLocaleString('id-ID')}</div>
                          <div className="text-[10px] text-gray-500">{new Date(a.date).toLocaleDateString()}</div>
                        </div>
                      </div>
                    ))}
                    {(!db?.resellerActions || db.resellerActions.length === 0) && (
                      <p className="text-center text-sm text-gray-500 py-4">No activity yet</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                <h3 className="mb-4 text-lg font-black uppercase text-white flex items-center gap-2">
                  <ShieldCheck size={20} className="text-purple-500" />
                  System Security & Health
                </h3>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-purple-900/30 bg-[#111] p-4">
                    <div className="text-[10px] font-black uppercase text-gray-500">XSS Protection</div>
                    <div className="text-sm font-bold text-green-500">ACTIVE</div>
                  </div>
                  <div className="rounded-xl border border-purple-900/30 bg-[#111] p-4">
                    <div className="text-[10px] font-black uppercase text-gray-500">SQLi Guard</div>
                    <div className="text-sm font-bold text-green-500">ACTIVE</div>
                  </div>
                  <div className="rounded-xl border border-purple-900/30 bg-[#111] p-4">
                    <div className="text-[10px] font-black uppercase text-gray-500">Anti-Deface</div>
                    <div className="text-sm font-bold text-green-500">ACTIVE</div>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* Flash Sales Tab */}
          {activeTab === 'flashsales' && (
            <div className="space-y-8">
              <div className="grid gap-8 lg:grid-cols-2">
                <div className="space-y-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="text-xl font-black uppercase text-white">Create Flash Sale</h3>
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Product</label>
                      <select 
                        value={newFlashSale.productId}
                        onChange={(e) => setNewFlashSale({...newFlashSale, productId: e.target.value})}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                      >
                        <option value="">Select Product</option>
                        {db?.products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-gray-500">Discount %</label>
                        <input 
                          type="number" 
                          value={newFlashSale.discountPercent}
                          onChange={(e) => setNewFlashSale({...newFlashSale, discountPercent: parseInt(e.target.value)})}
                          className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-gray-500">End Time</label>
                        <input 
                          type="datetime-local" 
                          value={newFlashSale.endTime}
                          onChange={(e) => setNewFlashSale({...newFlashSale, endTime: e.target.value})}
                          className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>
                    <button 
                      onClick={handleAddFlashSale}
                      className="w-full rounded-xl bg-purple-600 py-3 font-black uppercase tracking-widest text-white hover:bg-purple-500"
                    >
                      Launch Flash Sale
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xl font-black uppercase text-white">Active Flash Sales</h3>
                  <div className="grid gap-4">
                    {db?.flashSales?.map((sale) => {
                      const product = db.products.find(p => p.id === sale.productId);
                      return (
                        <div key={sale.id} className="flex items-center justify-between rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                          <div className="flex items-center gap-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white">
                              <Zap size={20} />
                            </div>
                            <div>
                              <span className="block font-black text-white">{product?.name}</span>
                              <span className="text-xs text-gray-500">-{sale.discountPercent}% • Ends: {new Date(sale.endTime).toLocaleString()}</span>
                            </div>
                          </div>
                          <button 
                            onClick={() => handleDeleteFlashSale(sale.id)}
                            className="rounded-lg bg-red-600/10 p-2 text-red-500 hover:bg-red-600 hover:text-white transition-all"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-8">
              <div className="grid gap-8 lg:grid-cols-3">
                <div className="space-y-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="text-xl font-black uppercase text-white">Create Notification</h3>
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Title</label>
                      <input 
                        type="text" 
                        value={newNotif.title}
                        onChange={(e) => setNewNotif({...newNotif, title: e.target.value})}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="e.g. Server Maintenance"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Message</label>
                      <textarea 
                        value={newNotif.message}
                        onChange={(e) => setNewNotif({...newNotif, message: e.target.value})}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="Notification message..."
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Type</label>
                      <select 
                        value={newNotif.type}
                        onChange={(e) => setNewNotif({...newNotif, type: e.target.value as any})}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                      >
                        <option value="info">Info (Blue)</option>
                        <option value="success">Success (Green)</option>
                        <option value="warning">Warning (Yellow)</option>
                      </select>
                    </div>
                    <button 
                      onClick={handleAddNotif}
                      className="w-full rounded-xl bg-purple-600 py-3 font-black uppercase tracking-widest text-white hover:bg-purple-500"
                    >
                      Broadcast Notification
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-2 space-y-4">
                  <h3 className="text-xl font-black uppercase text-white">Active Notifications</h3>
                  <div className="grid gap-4">
                    {db?.notifications?.map((n) => (
                      <div key={n.id} className="flex items-center justify-between rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center text-white",
                            n.type === 'success' ? 'bg-green-600' : n.type === 'warning' ? 'bg-yellow-600' : 'bg-blue-600'
                          )}>
                            <Bell size={20} />
                          </div>
                          <div>
                            <span className="block font-black text-white">{n.title}</span>
                            <span className="text-xs text-gray-500">{n.message}</span>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleDeleteNotif(n.id)}
                          className="rounded-lg bg-red-600/10 p-2 text-red-500 hover:bg-red-600 hover:text-white transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="space-y-8">
              <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                <h3 className="mb-6 text-xl font-black uppercase text-white">Dashboard Settings</h3>
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="block font-black text-white uppercase tracking-wide">Running Text</span>
                      <span className="text-xs text-gray-500">Enable/Disable promotional text on dashboard</span>
                    </div>
                    <button 
                      onClick={() => handleToggleSettings('runningTextOn')}
                      className={cn(
                        "relative h-8 w-14 rounded-full transition-colors",
                        db?.settings.runningTextOn ? "bg-purple-600" : "bg-gray-800"
                      )}
                    >
                      <motion.div 
                        animate={{ x: db?.settings.runningTextOn ? 24 : 4 }}
                        className="h-6 w-6 rounded-full bg-white shadow-md"
                      />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-gray-500">Running Text Content</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        defaultValue={db?.settings.runningText}
                        onBlur={(e) => handleUpdateRunningText(e.target.value)}
                        className="flex-1 rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                      />
                      <button className="rounded-xl bg-purple-600 px-4 text-white"><Save size={20} /></button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-gray-500">Admin WhatsApp (for notifications)</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        defaultValue={db?.users.find(u => u.role === 'admin')?.whatsapp}
                        onBlur={async (e) => {
                          if (!db) return;
                          const updatedUsers = db.users.map(u => u.role === 'admin' ? { ...u, whatsapp: e.target.value } : u);
                          await api.updateDb({ ...db, users: updatedUsers });
                          onRefresh();
                        }}
                        className="flex-1 rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="628123456789"
                      />
                      <button className="rounded-xl bg-purple-600 px-4 text-white"><Save size={20} /></button>
                    </div>
                  </div>

                  <div className="h-[2px] bg-purple-900/20" />

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="block font-black text-white uppercase tracking-wide">Reset Key System</span>
                      <span className="text-xs text-gray-500">Allow users to reset their keys</span>
                    </div>
                    <button 
                      onClick={() => handleToggleSettings('resetKeyOn')}
                      className={cn(
                        "relative h-8 w-14 rounded-full transition-colors",
                        db?.settings.resetKeyOn ? "bg-purple-600" : "bg-gray-800"
                      )}
                    >
                      <motion.div 
                        animate={{ x: db?.settings.resetKeyOn ? 24 : 4 }}
                        className="h-6 w-6 rounded-full bg-white shadow-md"
                      />
                    </button>
                  </div>

                  <div className="h-[2px] bg-purple-900/20" />

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="block font-black text-white uppercase tracking-wide">QRIS Instant Payment</span>
                      <span className="text-xs text-gray-500">Enable/Disable QRIS payment method for users</span>
                    </div>
                    <button 
                      onClick={() => handleToggleSettings('qrisActive')}
                      className={cn(
                        "relative h-8 w-14 rounded-full transition-colors",
                        db?.settings.qrisActive ? "bg-purple-600" : "bg-gray-800"
                      )}
                    >
                      <motion.div 
                        animate={{ x: db?.settings.qrisActive ? 24 : 4 }}
                        className="h-6 w-6 rounded-full bg-white shadow-md"
                      />
                    </button>
                  </div>

                  <div className="h-[2px] bg-purple-900/20" />

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-gray-500">APK Download Link</label>
                      <input 
                        type="text" 
                        defaultValue={db?.settings.apkDownloadLink}
                        onBlur={async (e) => {
                          if (!db) return;
                          await api.updateDb({ ...db, settings: { ...db.settings, apkDownloadLink: e.target.value } });
                          onRefresh();
                        }}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="https://mediafire.com/..."
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-gray-500">APK Version</label>
                      <input 
                        type="text" 
                        defaultValue={db?.settings.apkVersion}
                        onBlur={async (e) => {
                          if (!db) return;
                          await api.updateDb({ ...db, settings: { ...db.settings, apkVersion: e.target.value } });
                          onRefresh();
                        }}
                        className="w-full rounded-xl border-2 border-purple-900/50 bg-[#111] p-3 text-white outline-none focus:border-purple-500"
                        placeholder="1.0.0"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
