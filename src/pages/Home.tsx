import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Menu, X, ShoppingCart, History, 
  MessageCircle, LogOut, HelpCircle, ChevronRight,
  Plus, Minus, Tag, RefreshCw, Bell,
  User as UserIcon, BellRing, ShieldCheck,
  Lock, Phone, Download as DownloadIcon
} from "lucide-react";
import { User, DatabaseSchema, Product, Transaction, Promo, Review } from "../types";
import { api } from "../services/api";
import { cn } from "../lib/utils";
import Swal from "sweetalert2";
import { Link } from "react-router-dom";
import { Star, Download, Zap, TrendingUp, Award, Clock, Key, Activity } from "lucide-react";

/**
 * Mapping Produk ke Prefix sesuai contoh implementasi
 */
const PRODUCT_PREFIX_MAP: Record<string, string> = {
    'drip-cline': 'DP',
    'hg-cheats': 'HG',
    'apkmod-syahrul': 'AS',
    'drag-head': 'DH',
    'hologram': 'HO',
    'file-ios-imazing': 'FI',
    'br-mods-root': 'BR',
    'flourite-iosff': 'FF',
    'flourite-iosmlbb': 'FM',
    'gbox': 'GB',
    '8ball-vvip': '8B',
    'pandora-mlbb': 'PD',
    'senju-premium': 'SJ',
    'wolfball_android': 'WA',
    'wolfball_ios': 'WI',
    'pubg-solo': 'PG',
    'delta-force': 'DF',
    'ml-alara': 'ML',
    'fox-xiterz': 'FX',
    'br-emulator': 'BE'
};

/**
 * Generate Order ID unik dengan Prefix Produk sesuai contoh
 */
function generateOrderId(productId: string = '') {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 9000) + 1000;
    let prefix = PRODUCT_PREFIX_MAP[productId] || 'SYS';
    return `SYHRL-${prefix}.${random}.${timestamp}`;
}

interface HomeProps {
  user: User;
  db: DatabaseSchema | null;
  onRefresh: () => void;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
}

export default function Home({ user, db, onRefresh, onLogout, onUpdateUser }: HomeProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedPlanIndex, setSelectedPlanIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [promoCode, setPromoCode] = useState("");
  const [purchaseWhatsapp, setPurchaseWhatsapp] = useState(user.whatsapp || "");
  const [appliedPromo, setAppliedPromo] = useState<Promo | null>(null);
  const [showLogs, setShowLogs] = useState(false);
  const [showFaq, setShowFaq] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showApiDoc, setShowApiDoc] = useState(false);
  const [showKeys, setShowKeys] = useState(false);
  const [showResellerDash, setShowResellerDash] = useState(false);
  const [liveFeedTrx, setLiveFeedTrx] = useState<Transaction | null>(null);
  const [apiKey] = useState(`drip_${Math.random().toString(36).substr(2, 16)}`);
  const [baseUrl, setBaseUrl] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<'balance' | 'qris'>('balance');
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState<number | "">(1000);

  useEffect(() => {
    setBaseUrl(window.location.origin);
  }, []);

  // Profile Form State
  const [profileWhatsapp, setProfileWhatsapp] = useState(user.whatsapp || "");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    if (user.isBanned) {
      onLogout();
      Swal.fire({
        icon: 'error',
        title: 'Account Banned',
        text: 'Your account has been suspended by admin.',
        background: '#1a1a1a',
        color: '#fff'
      });
    }
  }, [user.isBanned]);

  useEffect(() => {
    const hasSeenWelcome = sessionStorage.getItem("welcome_seen");
    if (!hasSeenWelcome) {
      setShowWelcome(true);
      sessionStorage.setItem("welcome_seen", "true");
    }
  }, []);

  useEffect(() => {
    if (!db || db.transactions.length === 0) return;
    
    const interval = setInterval(() => {
      const approvedTrxs = db.transactions.filter(t => t.status === 'approved');
      if (approvedTrxs.length > 0) {
        const randomTrx = approvedTrxs[Math.floor(Math.random() * approvedTrxs.length)];
        setLiveFeedTrx(randomTrx);
        setTimeout(() => setLiveFeedTrx(null), 5000);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [db]);

  const getProductDiscount = (productId: string) => {
    if (!db) return 0;
    const sale = db.flashSales?.find(s => s.productId === productId && s.isActive && new Date(s.endTime) > new Date());
    return sale ? sale.discountPercent : 0;
  };

  const getResellerDiscount = () => {
    if (user.role !== 'reseller' || !user.resellerTier || !db || !db.settings.resellerDiscounts) return 0;
    return db.settings.resellerDiscounts[user.resellerTier] || 0;
  };

  const handleBuy = async () => {
    if (!selectedProduct || !db) return;

    const selectedPlan = selectedProduct.prices[selectedPlanIndex];
    if (!selectedPlan) {
      Swal.fire({ icon: 'error', title: 'Invalid Plan', background: '#1a1a1a', color: '#fff' });
      return;
    }
    let finalPrice = (selectedPlan.price || 0) * (quantity || 1);

    // Apply Flash Sale
    const flashDiscount = getProductDiscount(selectedProduct.id);
    if (flashDiscount > 0) {
      finalPrice = finalPrice * (1 - flashDiscount / 100);
    }

    // Apply Reseller Discount
    const resellerDiscount = getResellerDiscount();
    if (resellerDiscount > 0) {
      finalPrice = finalPrice * (1 - resellerDiscount / 100);
    }

    if (appliedPromo) {
      finalPrice = finalPrice * (1 - appliedPromo.percent / 100);
    }

    if (paymentMethod === 'balance' && user.balance < finalPrice) {
      Swal.fire({
        icon: "error",
        title: "Insufficient Balance",
        text: "Please top up your balance.",
        background: "#1a1a1a",
        color: "#fff",
      });
      return;
    }

    if (paymentMethod === 'qris') {
      try {
        if (finalPrice < 1000) {
          Swal.fire({ icon: 'warning', title: 'Nominal Too Small', text: 'Minimum payment via QRIS is Rp 1.000. Please add more quantity or choose another product.', background: '#1a1a1a', color: '#fff' });
          return;
        }
        Swal.fire({ title: 'Redirecting to Payment...', allowOutsideClick: false, didOpen: () => Swal.showLoading(), background: '#1a1a1a', color: '#fff' });
        
        const ref = generateOrderId(selectedProduct?.id || '');
        const res = await fetch('/api/qris/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: finalPrice, reference: ref })
        });
        const data = await res.json();
        
        if (data.status === 'success' || data.payment_url) {
          // Save pending transaction to DB
          const pendingTrx: Transaction = {
            id: ref,
            username: user.username,
            productId: selectedProduct.id,
            productName: selectedProduct.name,
            plan: selectedPlan.days,
            price: finalPrice,
            status: "waiting",
            paymentMethod: 'qris',
            date: new Date().toISOString(),
            whatsapp: purchaseWhatsapp || user.whatsapp || "",
            keys: [],
          };

          await api.updateDb({
            ...db,
            transactions: [pendingTrx, ...db.transactions]
          });

          // Redirect to Pakasir
          if (data.payment_url) {
            window.location.href = data.payment_url;
          } else {
            throw new Error("Gagal mendapatkan link pembayaran dari server.");
          }
        } else {
          const errorMsg = data.details ? (typeof data.details === 'object' ? JSON.stringify(data.details) : data.details) : (data.message || 'Failed to create QRIS');
          throw new Error(errorMsg);
        }
      } catch (e: any) {
        Swal.fire({ icon: 'error', title: 'Payment Error', text: e.message, background: '#1a1a1a', color: '#fff' });
      }
      return;
    }

    const isAutoDelivery = selectedProduct.autoDelivery && selectedProduct.stock && selectedProduct.stock.length > 0;
    
    // Calculate expiry date
    const days = parseInt(selectedPlan.days);
    const expiryDate = isAutoDelivery ? new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString() : undefined;
    
    const transaction: Transaction = {
      id: `TRX-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      username: user.username,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      plan: selectedPlan.days,
      price: finalPrice,
      status: isAutoDelivery ? "approved" : "waiting",
      paymentMethod: 'balance',
      date: new Date().toISOString(),
      whatsapp: purchaseWhatsapp || user.whatsapp || "",
      keys: isAutoDelivery ? [selectedProduct.stock![0]] : [],
      expiryDate: expiryDate,
    };

    try {
      const updatedUsers = db.users.map((u) =>
        u.username === user.username ? { ...u, balance: u.balance - finalPrice } : u
      );

      // If auto delivery, remove key from stock
      let updatedProducts = db.products;
      if (isAutoDelivery) {
        updatedProducts = db.products.map(p => 
          p.id === selectedProduct.id 
            ? { ...p, stock: p.stock!.slice(1) } 
            : p
        );
      }

      const updatedDb: DatabaseSchema = {
        ...db,
        users: updatedUsers,
        products: updatedProducts,
        transactions: [transaction, ...db.transactions],
      };

      // Update promo usage if applied
      if (appliedPromo) {
        updatedDb.promos = db.promos.map(p => 
          p.code === appliedPromo.code 
            ? { ...p, usedCount: p.usedCount + 1, usedBy: [...p.usedBy, user.username] }
            : p
        );
      }

      await api.updateDb(updatedDb);
      onRefresh();
      
      // Update local user state balance
      user.balance -= finalPrice;
      localStorage.setItem("user", JSON.stringify(user));

      Swal.fire({
        icon: "success",
        title: isAutoDelivery ? "Purchase Successful!" : "Order Placed!",
        text: isAutoDelivery 
          ? "Your key has been delivered automatically. Check Transaction History." 
          : "Your order is waiting for admin approval.",
        background: "#1a1a1a",
        color: "#fff",
      });

      setSelectedProduct(null);
      setAppliedPromo(null);
      setPromoCode("");
      setSelectedPlanIndex(0);
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Failed to process transaction.",
        background: "#1a1a1a",
        color: "#fff",
      });
    }
  };

  const handleTopUp = async () => {
    if (!topUpAmount || topUpAmount < 1000) {
      Swal.fire({ icon: 'error', title: 'Invalid Amount', text: 'Minimum top up is Rp 1.000', background: '#1a1a1a', color: '#fff' });
      return;
    }

    try {
      Swal.fire({ title: 'Redirecting to Payment...', allowOutsideClick: false, didOpen: () => Swal.showLoading(), background: '#1a1a1a', color: '#fff' });
      
      const ref = `SYHRL-TOP.${Math.floor(Math.random() * 9000) + 1000}.${Date.now()}`;
      const res = await fetch('/api/qris/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: topUpAmount, reference: ref })
      });
      const data = await res.json();
      
      if (data.status === 'success' || data.payment_url) {
        // Save pending top-up to DB
        const pendingTrx: Transaction = {
          id: ref,
          username: user.username,
          productId: 'TOPUP',
          productName: 'Top Up Saldo',
          plan: 'Saldo',
          price: topUpAmount,
          status: "waiting",
          paymentMethod: 'qris',
          date: new Date().toISOString(),
          whatsapp: user.whatsapp || "",
          keys: [],
        };

        await api.updateDb({
          ...db!,
          transactions: [pendingTrx, ...db!.transactions]
        });

        // Redirect to Pakasir
        if (data.payment_url) {
          window.location.href = data.payment_url;
        } else {
          throw new Error("Gagal mendapatkan link pembayaran dari server.");
        }
      } else {
        throw new Error(data.message || 'Failed to create payment link');
      }
    } catch (e: any) {
      Swal.fire({ icon: 'error', title: 'Top Up Error', text: e.message, background: '#1a1a1a', color: '#fff' });
    }
  };

  const handleResetKey = () => {
    if (user.isBanned) return;
    if (!db?.settings.resetKeyOn) {
      Swal.fire({ icon: 'info', title: 'Reset Key Disabled', text: 'Reset key feature is currently disabled by admin.', background: '#1a1a1a', color: '#fff' });
      return;
    }
    Swal.fire({
      title: 'Reset Key',
      text: 'Are you sure you want to reset your key? This action might have a cooldown.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#9333ea',
      confirmButtonText: 'Yes, Reset!',
      background: '#1a1a1a',
      color: '#fff'
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({ icon: 'success', title: 'Key Reset Successful', text: 'Your HWID/Key has been reset.', background: '#1a1a1a', color: '#fff' });
      }
    });
  };

  const handleUpdateProfile = async () => {
    if (!db) return;
    try {
      const updatedUsers = db.users.map(u => 
        u.username === user.username 
          ? { ...u, whatsapp: profileWhatsapp, password: newPassword || u.password } 
          : u
      );
      await api.updateDb({ ...db, users: updatedUsers });
      
      const updatedUser = { ...user, whatsapp: profileWhatsapp };
      if (newPassword) updatedUser.password = newPassword;
      onUpdateUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      
      setNewPassword("");
      setShowProfile(false);
      Swal.fire({ icon: 'success', title: 'Profile Updated', background: '#1a1a1a', color: '#fff' });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error Updating Profile', background: '#1a1a1a', color: '#fff' });
    }
  };

  const checkPromo = () => {
    if (!db || !promoCode) return;
    const promo = db.promos.find(p => p.code.toUpperCase() === promoCode.toUpperCase());
    
    if (!promo) {
      Swal.fire({ icon: 'error', title: 'Invalid Code', background: '#1a1a1a', color: '#fff' });
      return;
    }

    if (promo.usedCount >= promo.maxUsage) {
      Swal.fire({ icon: 'error', title: 'Promo Limit Reached', background: '#1a1a1a', color: '#fff' });
      return;
    }

    if (promo.usedBy.includes(user.username)) {
      Swal.fire({ icon: 'error', title: 'Already Used', text: 'You have already used this promo code.', background: '#1a1a1a', color: '#fff' });
      return;
    }

    setAppliedPromo(promo);
    Swal.fire({ icon: 'success', title: 'Promo Applied!', text: `You got ${promo.percent}% discount.`, background: '#1a1a1a', color: '#fff' });
  };

  // Background check for pending transactions
  useEffect(() => {
    if (!db || !user) return;
    
    const checkPending = async () => {
      const pendingTransactions = db.transactions.filter(t => 
        t.username === user.username && 
        t.status === 'waiting' && 
        t.paymentMethod === 'qris'
      );

      if (pendingTransactions.length === 0) return;

      let dbChanged = false;
      let newDb = { ...db };
      let newUser = { ...user };

      for (const trx of pendingTransactions) {
        try {
          const res = await fetch(`/api/qris/check/${trx.id}?amount=${trx.price}`);
          const data = await res.json();

          if (data.data?.status === 'PAID') {
            dbChanged = true;
            if (trx.productId === 'TOPUP') {
              // Handle Top Up
              newDb.users = newDb.users.map(u => 
                u.username === trx.username ? { ...u, balance: u.balance + trx.price } : u
              );
              if (trx.username === user.username) {
                newUser.balance += trx.price;
              }
              newDb.transactions = newDb.transactions.map(t => 
                t.id === trx.id ? { ...t, status: 'approved' } : t
              );
            } else {
              // Handle Purchase
              const product = newDb.products.find(p => p.id === trx.productId);
              const isAutoDelivery = product?.autoDelivery && product.stock && product.stock.length > 0;
              
              let keys: string[] = [];
              if (isAutoDelivery) {
                keys = [product.stock![0]];
                newDb.products = newDb.products.map(p => 
                  p.id === trx.productId ? { ...p, stock: p.stock!.slice(1) } : p
                );
              }

              newDb.transactions = newDb.transactions.map(t => 
                t.id === trx.id ? { ...t, status: 'approved', keys: keys } : t
              );
            }
          }
        } catch (err) {
          console.error("Error checking pending transaction:", err);
        }
      }

      if (dbChanged) {
        await api.updateDb(newDb);
        onUpdateUser(newUser);
        localStorage.setItem("user", JSON.stringify(newUser));
        onRefresh();
        Swal.fire({ 
          icon: 'success', 
          title: 'Payment Detected!', 
          text: 'Your pending payment has been processed successfully.', 
          background: '#1a1a1a', 
          color: '#fff' 
        });
      }
    };

    const interval = setInterval(checkPending, 30000); // Check every 30 seconds
    checkPending(); // Initial check
    return () => clearInterval(interval);
  }, [db, user, onRefresh, onUpdateUser]);

  return (
    <div className="relative min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b-4 border-purple-600 bg-[#111] px-4 py-4 shadow-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="https://cdn-uploads.huggingface.co/production/uploads/noauth/8W2qfrJxJ0G0EplunCycM.jpeg" 
              alt="Logo" 
              className="h-10 w-10 rounded-lg border-2 border-purple-500"
            />
            <h1 className="text-xl font-black tracking-tighter text-white md:text-2xl">DRIP CLIENT</h1>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {user.role === 'reseller' && (
              <button 
                onClick={() => setShowResellerDash(true)}
                className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-1.5 text-xs font-black uppercase tracking-widest text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-purple-500 md:flex"
              >
                <ShieldCheck size={14} />
                Reseller Panel
              </button>
            )}
            <div className="hidden items-center gap-2 rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] px-3 py-1.5 md:flex">
              <span className="text-xs font-bold text-gray-400">👏 Hello, {user.username}</span>
              <div className="h-4 w-[2px] bg-purple-900/50" />
              <div className="flex items-center gap-1 text-purple-400">
                <span className="text-xs font-black">Rp</span>
                <span className="font-black">{user.balance.toLocaleString('id-ID')}</span>
              </div>
              <button 
                onClick={() => setShowTopUpModal(true)}
                className="ml-2 rounded-lg bg-green-600 px-2 py-1 text-[10px] font-black uppercase text-white hover:bg-green-500"
              >
                Top Up
              </button>
            </div>

            <button 
              onClick={() => setShowKeys(true)}
              className="rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-2 text-gray-400 transition-all hover:border-purple-500 hover:text-purple-500"
            >
              <Key size={20} />
            </button>
            
            <button 
              onClick={() => setShowNotifications(true)}
              className="relative rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-2 text-gray-400 transition-all hover:border-purple-500 hover:text-purple-500"
            >
              <Bell size={20} />
              {db?.notifications && db.notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-black text-white">
                  {db.notifications.length}
                </span>
              )}
            </button>

            <button 
              onClick={() => setShowProfile(true)}
              className="rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-2 text-gray-400 transition-all hover:border-purple-500 hover:text-purple-500"
            >
              <UserIcon size={20} />
            </button>
            
            <button 
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="rounded-xl border-2 border-purple-600 bg-purple-600 p-2 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {/* Running Text */}
      {db?.settings.runningTextOn && (
        <div className="bg-purple-600 py-2 text-white overflow-hidden whitespace-nowrap border-b-2 border-black">
          <motion.div
            animate={{ x: ["100%", "-100%"] }}
            transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
            className="inline-block font-black uppercase tracking-widest"
          >
            {db.settings.runningText} • {db.settings.runningText} • {db.settings.runningText}
          </motion.div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-6xl p-4 md:p-8">
        <div className="mb-8 flex items-center justify-between md:hidden">
           <div className="flex items-center gap-2 rounded-xl border-2 border-purple-900/50 bg-[#111] px-4 py-2">
              <span className="text-sm font-bold text-gray-400">Balance:</span>
              <div className="flex items-center gap-1 text-purple-400">
                <span className="text-xs font-black">Rp</span>
                <span className="text-lg font-black">{user.balance.toLocaleString('id-ID')}</span>
              </div>
              <button 
                onClick={() => setShowTopUpModal(true)}
                className="ml-2 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-black uppercase text-white"
              >
                Top Up
              </button>
           </div>
        </div>

        <h2 className="mb-8 text-4xl font-black uppercase tracking-tighter text-white">
          Available <span className="text-purple-500 underline decoration-4 underline-offset-8">Products</span>
        </h2>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {db?.products.map((product) => (
            <motion.div
              key={product.id}
              whileHover={{ y: -5 }}
              className="group relative overflow-hidden rounded-2xl border-4 border-purple-600 bg-[#111] p-4 shadow-[8px_8px_0px_0px_rgba(147,51,234,0.3)] transition-all hover:shadow-[12px_12px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="relative mb-4 aspect-video overflow-hidden rounded-xl border-2 border-purple-900/50">
                <img 
                  src={product.image} 
                  alt={product.name} 
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                
                {/* Flash Sale Badge */}
                {getProductDiscount(product.id) > 0 && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 rounded-lg bg-red-600 px-2 py-1 text-[10px] font-black uppercase text-white animate-pulse">
                    <Zap size={12} />
                    Flash Sale -{getProductDiscount(product.id)}%
                  </div>
                )}

                <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-purple-600 px-3 py-1 text-xs font-black uppercase tracking-widest text-white">
                    Premium
                  </span>
                  
                  {/* Status Badge */}
                  <span className={cn(
                    "rounded-lg px-2 py-1 text-[10px] font-black uppercase tracking-widest border",
                    product.status === 'UNDETECTED' ? 'bg-green-600/20 text-green-500 border-green-500/30' :
                    product.status === 'TESTING' ? 'bg-yellow-600/20 text-yellow-500 border-yellow-500/30' :
                    product.status === 'UPDATING' ? 'bg-blue-600/20 text-blue-500 border-blue-500/30' :
                    'bg-red-600/20 text-red-500 border-red-500/30'
                  )}>
                    {product.status}
                  </span>

                  {/* Rating Display */}
                  {db?.reviews && db.reviews.filter(r => r.productId === product.id).length > 0 && (
                    <div className="flex items-center gap-1 rounded-lg bg-black/60 px-2 py-1 text-[10px] font-bold text-yellow-500 backdrop-blur-sm">
                      <Star size={10} fill="currentColor" />
                      {(db.reviews.filter(r => r.productId === product.id).reduce((acc, r) => acc + r.rating, 0) / db.reviews.filter(r => r.productId === product.id).length).toFixed(1)}
                    </div>
                  )}
                </div>
              </div>

              <h3 className="mb-2 text-2xl font-black uppercase tracking-tighter text-white">{product.name}</h3>
              <p className="mb-4 text-sm text-gray-400 line-clamp-2">{product.description}</p>
              
              <div className="mb-6 space-y-2">
                {product.features.map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-gray-300">
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-600/20 text-purple-500">
                      <ChevronRight size={14} />
                    </div>
                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => setSelectedProduct(product)}
                className="w-full rounded-xl border-2 border-purple-600 bg-purple-600 py-3 font-black uppercase tracking-widest text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:bg-purple-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
              >
                View Plans
              </button>
            </motion.div>
          ))}
        </div>
      </main>

      {/* Live Transaction Feed */}
      <AnimatePresence>
        {liveFeedTrx && (
          <motion.div
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: 20, opacity: 1 }}
            exit={{ x: -100, opacity: 0 }}
            className="fixed bottom-24 left-0 z-50 flex items-center gap-3 rounded-2xl border-2 border-purple-600 bg-[#111] p-3 shadow-[4px_4px_0px_0px_rgba(147,51,234,1)] md:bottom-8"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white">
              <ShoppingCart size={20} />
            </div>
            <div className="pr-4">
              <div className="text-[10px] font-black uppercase text-purple-500 tracking-tighter">New Purchase!</div>
              <div className="text-xs font-bold text-white">
                <span className="text-purple-400">{liveFeedTrx.username.substring(0, 3)}***</span> bought {liveFeedTrx.productName}
              </div>
              <div className="text-[10px] text-gray-500">Just now</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Key Manager Modal */}
      <AnimatePresence>
        {showKeys && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border-4 border-purple-600 bg-[#111] p-8 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="rounded-2xl bg-purple-600 p-3 text-white">
                    <Key size={28} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black uppercase tracking-tighter text-white">My Keys & Downloads</h2>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Manage your purchases</p>
                  </div>
                </div>
                <button onClick={() => setShowKeys(false)} className="text-gray-500 hover:text-white transition-colors">
                  <X size={32} />
                </button>
              </div>

              <div className="grid gap-4">
                {db?.transactions.filter(t => t.username === user.username && t.status === 'approved').map((trx) => {
                  const product = db.products.find(p => p.id === trx.productId || p.name === trx.productName);
                  return (
                    <div key={trx.id} className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6 transition-all hover:border-purple-600/50">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          {product && (
                            <img src={product.image} alt="" className="h-16 w-16 rounded-xl object-cover border-2 border-purple-900/50" />
                          )}
                          <div>
                            <h3 className="text-lg font-black text-white uppercase">{trx.productName}</h3>
                            <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                              <span className="rounded bg-purple-900/30 px-2 py-0.5 text-purple-400">{trx.plan}</span>
                              <span>•</span>
                              <span>{new Date(trx.date).toLocaleDateString()}</span>
                            </div>
                            {trx.expiryDate && (
                              <div className="mt-2 flex items-center gap-2">
                                <Clock size={12} className="text-yellow-500" />
                                <span className={cn(
                                  "text-[10px] font-black uppercase tracking-widest",
                                  new Date(trx.expiryDate).getTime() - Date.now() < 3600000 ? "text-red-500 animate-pulse" : "text-yellow-500"
                                )}>
                                  Expires: {new Date(trx.expiryDate).toLocaleString()}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {trx.expiryDate && new Date(trx.expiryDate).getTime() - Date.now() < 3600000 && (
                            <button 
                              onClick={() => {
                                const message = `Halo Admin, saya ingin memperpanjang key ${trx.productName} saya yang akan habis dalam waktu dekat. ID: ${trx.id}`;
                                window.open(`https://wa.me/${db?.users.find(u => u.role === 'admin')?.whatsapp || ""}?text=${encodeURIComponent(message)}`, '_blank');
                              }}
                              className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-xs font-black uppercase tracking-widest text-white transition-all hover:bg-green-500"
                            >
                              <MessageCircle size={16} />
                              Renew via WA
                            </button>
                          )}
                          {product?.downloadLink && (
                            <a 
                              href={product.downloadLink}
                              target="_blank"
                              className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-xs font-black uppercase tracking-widest text-white transition-all hover:bg-green-500"
                            >
                              <Download size={16} />
                              Download
                            </a>
                          )}
                          {!trx.isReviewed && (
                            <button 
                              onClick={() => {
                                Swal.fire({
                                  title: 'Rate Product',
                                  html: `
                                    <div class="flex flex-col gap-4">
                                      <select id="swal-rating" class="swal2-input bg-[#111] text-white border-purple-900/50">
                                        <option value="5">5 Stars ⭐⭐⭐⭐⭐</option>
                                        <option value="4">4 Stars ⭐⭐⭐⭐</option>
                                        <option value="3">3 Stars ⭐⭐⭐</option>
                                        <option value="2">2 Stars ⭐⭐</option>
                                        <option value="1">1 Star ⭐</option>
                                      </select>
                                      <textarea id="swal-comment" class="swal2-textarea bg-[#111] text-white border-purple-900/50" placeholder="Your review..."></textarea>
                                    </div>
                                  `,
                                  background: '#1a1a1a',
                                  color: '#fff',
                                  confirmButtonText: 'Submit Review',
                                  confirmButtonColor: '#9333ea',
                                  preConfirm: () => {
                                    return {
                                      rating: (document.getElementById('swal-rating') as HTMLSelectElement).value,
                                      comment: (document.getElementById('swal-comment') as HTMLTextAreaElement).value
                                    }
                                  }
                                }).then(async (result) => {
                                  if (result.isConfirmed && db) {
                                    const review: Review = {
                                      id: Date.now().toString(),
                                      username: user.username,
                                      productId: trx.productId || product?.id || "",
                                      rating: parseInt(result.value.rating),
                                      comment: result.value.comment,
                                      date: new Date().toISOString()
                                    };
                                    const updatedTrxs = db.transactions.map(t => t.id === trx.id ? { ...t, isReviewed: true } : t);
                                    await api.updateDb({ ...db, reviews: [...(db.reviews || []), review], transactions: updatedTrxs });
                                    onRefresh();
                                    Swal.fire({ icon: 'success', title: 'Review Submitted!', background: '#1a1a1a', color: '#fff' });
                                  }
                                });
                              }}
                              className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-xs font-black uppercase tracking-widest text-white transition-all hover:bg-purple-500"
                            >
                              <Star size={16} />
                              Rate
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-6 space-y-2">
                        <label className="text-[10px] font-black uppercase text-gray-500">Your Keys</label>
                        <div className="grid gap-2">
                          {trx.keys.map((key, kIdx) => (
                            <div key={kIdx} className="flex items-center justify-between rounded-xl border border-purple-900/30 bg-[#111] p-3">
                              <code className="text-sm font-mono text-purple-400">{key}</code>
                              <button 
                                onClick={() => {
                                  navigator.clipboard.writeText(key);
                                  Swal.fire({ icon: 'success', title: 'Copied!', toast: true, position: 'top-end', timer: 2000, showConfirmButton: false, background: '#1a1a1a', color: '#fff' });
                                }}
                                className="text-gray-500 hover:text-white"
                              >
                                <RefreshCw size={14} />
                              </button>
                            </div>
                          ))}
                          {trx.keys.length === 0 && (
                            <div className="text-xs italic text-gray-500">Keys will appear here once approved by admin.</div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {db?.transactions.filter(t => t.username === user.username && t.status === 'approved').length === 0 && (
                  <div className="py-20 text-center">
                    <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-purple-900/20 text-purple-500">
                      <History size={40} />
                    </div>
                    <h3 className="text-xl font-black text-white uppercase">No Keys Found</h3>
                    <p className="text-gray-500">You haven't purchased any products yet.</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Welcome Popup */}
      <AnimatePresence>
        {showWelcome && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="relative w-full max-w-md rounded-3xl border-4 border-purple-600 bg-[#111] p-8 text-center shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <button 
                onClick={() => setShowWelcome(false)}
                className="absolute right-4 top-4 text-gray-500 hover:text-white"
              >
                <X size={24} />
              </button>
              
              <img 
                src="https://cdn-uploads.huggingface.co/production/uploads/noauth/8W2qfrJxJ0G0EplunCycM.jpeg" 
                alt="Logo" 
                className="mx-auto mb-6 h-24 w-24 rounded-2xl border-4 border-purple-500"
              />
              
              <h2 className="mb-2 text-3xl font-black uppercase tracking-tighter text-white">Welcome! {user.username}</h2>
              <p className="mb-8 text-gray-400">
                Untuk mengetahui perkembangan harga atau mendapatkan update silahkan join saluran whatsapp kami sekarang.
              </p>
              
              <a 
                href="https://whatsapp.com/channel/0029Vb5PSnZF1YlOrxEO4n23" 
                target="_blank"
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#25D366] py-4 text-lg font-black uppercase tracking-widest text-white transition-all hover:scale-105 active:scale-95"
              >
                <MessageCircle size={24} />
                Join Now
              </a>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Product Options Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="w-full max-w-lg rounded-3xl border-4 border-purple-600 bg-[#111] p-6 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-black uppercase tracking-tighter text-white">{selectedProduct.name} Plans</h2>
                <button onClick={() => setSelectedProduct(null)} className="text-gray-500 hover:text-white"><X size={24} /></button>
              </div>

              <div className="mb-6 grid grid-cols-2 gap-3">
                {selectedProduct.prices.map((plan, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedPlanIndex(idx)}
                    className={cn(
                      "flex flex-col items-center rounded-xl border-2 p-4 transition-all",
                      selectedPlanIndex === idx 
                        ? "border-purple-600 bg-purple-900/40 shadow-[4px_4px_0px_0px_rgba(147,51,234,1)]" 
                        : "border-purple-900/50 bg-[#0a0a0a] hover:border-purple-500"
                    )}
                  >
                    <span className="text-sm font-bold text-gray-400 uppercase">{plan.days}</span>
                    <span className="text-xl font-black text-purple-500">Rp {plan.price.toLocaleString('id-ID')}</span>
                  </button>
                ))}
              </div>

              <div className="mb-6 space-y-4">
                <div className="flex items-center justify-between rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                  <span className="font-bold text-gray-400">Quantity</span>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-900/50 text-white hover:bg-purple-600"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-xl font-black text-white">{quantity}</span>
                    <button 
                      onClick={() => setQuantity(quantity + 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-900/50 text-white hover:bg-purple-600"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
                  <input 
                    type="text" 
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Enter Promo Code"
                    className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] py-3 pl-11 pr-24 text-white outline-none focus:border-purple-500"
                  />
                  <button 
                    onClick={checkPromo}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-black uppercase text-white hover:bg-purple-500"
                  >
                    Apply
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-gray-500">WhatsApp Number (For Delivery)</label>
                  <input 
                    type="tel" 
                    value={purchaseWhatsapp}
                    onChange={(e) => setPurchaseWhatsapp(e.target.value)}
                    placeholder="e.g. 628123456789"
                    className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {db?.settings.qrisActive && (
                <div className="mb-6 space-y-2">
                  <label className="text-[10px] font-black uppercase text-gray-500">Payment Method</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setPaymentMethod('balance')}
                      className={cn(
                        "flex flex-col items-center rounded-xl border-2 p-3 transition-all",
                        paymentMethod === 'balance' 
                          ? "border-purple-600 bg-purple-900/40" 
                          : "border-purple-900/50 bg-[#0a0a0a]"
                      )}
                    >
                      <span className="mb-1 text-xs font-black text-purple-500">Rp</span>
                      <span className="text-[10px] font-black uppercase">Saldo (Rp {user.balance.toLocaleString('id-ID')})</span>
                    </button>
                    <button
                      onClick={() => setPaymentMethod('qris')}
                      className={cn(
                        "flex flex-col items-center rounded-xl border-2 p-3 transition-all",
                        paymentMethod === 'qris' 
                          ? "border-purple-600 bg-purple-900/40" 
                          : "border-purple-900/50 bg-[#0a0a0a]"
                      )}
                    >
                      <ShoppingCart size={18} className="mb-1 text-purple-500" />
                      <span className="text-[10px] font-black uppercase">QRIS Instant</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="mb-6 flex items-center justify-between rounded-xl bg-purple-900/20 p-4">
                <span className="font-bold text-gray-400">Total Price</span>
                <div className="text-right">
                  {appliedPromo && (
                    <span className="block text-xs text-gray-500 line-through">
                      Rp {((selectedProduct.prices[selectedPlanIndex].price || 0) * quantity).toLocaleString('id-ID')}
                    </span>
                  )}
                  <span className="text-2xl font-black text-purple-500">
                    Rp {((selectedProduct.prices[selectedPlanIndex].price || 0) * quantity * (appliedPromo ? (1 - appliedPromo.percent / 100) : 1)).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              <button 
                onClick={handleBuy}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-purple-600 py-4 text-lg font-black uppercase tracking-widest text-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] transition-all hover:bg-purple-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
              >
                <ShoppingCart size={24} />
                Buy Now
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Navbar Drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 z-[45] bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 right-0 top-0 z-50 w-full max-w-xs border-l-4 border-purple-600 bg-[#111] p-6 shadow-2xl"
            >
              <div className="mb-8 flex items-center justify-between">
                <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Quick Actions</h2>
                <button onClick={() => setIsMenuOpen(false)} className="text-gray-500 hover:text-white"><X size={24} /></button>
              </div>

              <div className="space-y-4">
                <button 
                  onClick={() => { handleResetKey(); setIsMenuOpen(false); }}
                  className="flex w-full items-center gap-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4 text-left transition-all hover:border-purple-500 hover:bg-purple-900/20"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600 text-white">
                    <RefreshCw size={24} />
                  </div>
                  <div>
                    <span className="block font-black uppercase tracking-widest text-white">Reset Key</span>
                    <span className="text-xs text-gray-500">Reset your HWID/Key</span>
                  </div>
                </button>

                <button 
                  onClick={() => { setShowLogs(true); setIsMenuOpen(false); }}
                  className="flex w-full items-center gap-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4 text-left transition-all hover:border-purple-500 hover:bg-purple-900/20"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600 text-white">
                    <History size={24} />
                  </div>
                  <div>
                    <span className="block font-black uppercase tracking-widest text-white">Logs Transaksi</span>
                    <span className="text-xs text-gray-500">View your purchase history</span>
                  </div>
                </button>

                <button 
                  onClick={() => { setShowFaq(true); setIsMenuOpen(false); }}
                  className="flex w-full items-center gap-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4 text-left transition-all hover:border-purple-500 hover:bg-purple-900/20"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600 text-white">
                    <HelpCircle size={24} />
                  </div>
                  <div>
                    <span className="block font-black uppercase tracking-widest text-white">FAQ</span>
                    <span className="text-xs text-gray-500">Frequently asked questions</span>
                  </div>
                </button>

                <button 
                  onClick={() => { setShowApiDoc(true); setIsMenuOpen(false); }}
                  className="flex w-full items-center gap-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4 text-left transition-all hover:border-purple-500 hover:bg-purple-900/20"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600 text-white">
                    <RefreshCw size={24} />
                  </div>
                  <div>
                    <span className="block font-black uppercase tracking-widest text-white">API Documentation</span>
                    <span className="text-xs text-gray-500">Developer API access</span>
                  </div>
                </button>

                <Link 
                  to="/status"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex w-full items-center gap-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4 text-left transition-all hover:border-purple-500 hover:bg-purple-900/20"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-600 text-white">
                    <Activity size={24} />
                  </div>
                  <div>
                    <span className="block font-black uppercase tracking-widest text-white">Cheat Status</span>
                    <span className="text-xs text-gray-500">Real-time security monitor</span>
                  </div>
                </Link>

                <Link 
                  to="/download"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex w-full items-center gap-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4 text-left transition-all hover:border-purple-500 hover:bg-purple-900/20"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
                    <DownloadIcon size={24} />
                  </div>
                  <div>
                    <span className="block font-black uppercase tracking-widest text-white">Download APK</span>
                    <span className="text-xs text-gray-500">Get the latest version</span>
                  </div>
                </Link>

                <a 
                  href="https://whatsapp.com/channel/0029Vb5PSnZF1YlOrxEO4n23"
                  target="_blank"
                  className="flex w-full items-center gap-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4 text-left transition-all hover:border-purple-500 hover:bg-purple-900/20"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#25D366] text-white">
                    <MessageCircle size={24} />
                  </div>
                  <div>
                    <span className="block font-black uppercase tracking-widest text-white">Support</span>
                    <span className="text-xs text-gray-500">Contact our support team</span>
                  </div>
                </a>

                <div className="pt-8">
                  <button 
                    onClick={onLogout}
                    className="flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-red-600/50 bg-red-600/10 py-4 font-black uppercase tracking-widest text-red-500 transition-all hover:bg-red-600 hover:text-white"
                  >
                    <LogOut size={20} />
                    Logout
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Transaction Logs Modal */}
      <AnimatePresence>
        {showLogs && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-2xl rounded-3xl border-4 border-purple-600 bg-[#111] p-6 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Transaction Logs</h2>
                <button onClick={() => setShowLogs(false)} className="text-gray-500 hover:text-white"><X size={24} /></button>
              </div>

              <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-2">
                {db?.transactions.filter(t => t.username === user.username).length === 0 ? (
                  <div className="py-12 text-center text-gray-500">No transactions yet.</div>
                ) : (
                  db?.transactions.filter(t => t.username === user.username).map((trx) => (
                    <div key={trx.id} className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-500 uppercase">{trx.id}</span>
                        <span className={cn(
                          "rounded-lg px-3 py-1 text-[10px] font-black uppercase tracking-widest",
                          trx.status === 'approved' ? 'bg-green-600 text-white' : 
                          trx.status === 'rejected' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-white'
                        )}>
                          {trx.status}
                        </span>
                      </div>
                      <h4 className="text-lg font-black text-white">{trx.productName}</h4>
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-gray-400">{trx.plan} Plan</span>
                        <span className="font-bold text-purple-400">Rp {trx.price.toLocaleString('id-ID')}</span>
                      </div>
                      {trx.keys.length > 0 && (
                        <div className="mt-4 rounded-xl bg-purple-900/20 p-3">
                          <span className="mb-2 block text-xs font-bold uppercase text-purple-400">Keys:</span>
                          <div className="space-y-1">
                            {trx.keys.map((key, i) => (
                              <code key={i} className="block rounded bg-black/40 p-1 text-xs text-white">{key}</code>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="mt-3 text-[10px] text-gray-600">
                        {new Date(trx.date).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FAQ Modal */}
      <AnimatePresence>
        {showFaq && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-2xl rounded-3xl border-4 border-purple-600 bg-[#111] p-6 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-black uppercase tracking-tighter text-white">FAQ</h2>
                <button onClick={() => setShowFaq(false)} className="text-gray-500 hover:text-white"><X size={24} /></button>
              </div>

              <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-2">
                {[
                  { q: "Bagaimana cara membeli key?", a: "Pilih produk, pilih paket, masukkan quantity, dan klik Buy Now. Pastikan saldo anda cukup." },
                  { q: "Berapa lama proses pembelian?", a: "Admin akan memproses pembelian anda maksimal 1x24 jam. Cek Logs Transaksi secara berkala." },
                  { q: "Bagaimana jika saldo saya kurang?", a: "Hubungi admin via WhatsApp untuk melakukan top up saldo." },
                  { q: "Apakah produk ini aman?", a: "Kami selalu memberikan update terbaru untuk menjaga keamanan akun anda." }
                ].map((item, i) => (
                  <div key={i} className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-5">
                    <h4 className="mb-2 font-black text-purple-400 uppercase tracking-wide">Q: {item.q}</h4>
                    <p className="text-sm text-gray-400">A: {item.a}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Notification Center */}
      <AnimatePresence>
        {showNotifications && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-lg rounded-3xl border-4 border-purple-600 bg-[#111] p-6 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BellRing className="text-purple-500" size={24} />
                  <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Notifications</h2>
                </div>
                <button onClick={() => setShowNotifications(false)} className="text-gray-500 hover:text-white"><X size={24} /></button>
              </div>

              <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-2">
                {!db?.notifications || db.notifications.length === 0 ? (
                  <div className="py-8 text-center text-gray-500">No new notifications</div>
                ) : (
                  db.notifications.map((n) => (
                    <div key={n.id} className={cn(
                      "rounded-2xl border-2 p-4",
                      n.type === 'success' ? 'border-green-600/50 bg-green-600/5' : 
                      n.type === 'warning' ? 'border-yellow-600/50 bg-yellow-600/5' : 'border-purple-900/50 bg-[#0a0a0a]'
                    )}>
                      <div className="mb-1 flex items-center justify-between">
                        <span className="font-black text-white">{n.title}</span>
                        <span className="text-[10px] text-gray-500">{new Date(n.date).toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm text-gray-400">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Profile Management */}
      <AnimatePresence>
        {showProfile && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border-4 border-purple-600 bg-[#111] p-6 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserIcon className="text-purple-500" size={24} />
                  <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Profile</h2>
                </div>
                <button onClick={() => setShowProfile(false)} className="text-gray-500 hover:text-white"><X size={24} /></button>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-4 rounded-2xl bg-[#0a0a0a] p-4 border-2 border-purple-900/50">
                  <div className="h-16 w-16 rounded-full bg-purple-600 flex items-center justify-center text-white text-2xl font-black">
                    {user.username[0].toUpperCase()}
                  </div>
                  <div>
                    <span className="block text-xl font-black text-white">{user.username}</span>
                    <span className="text-xs text-gray-500 uppercase font-bold tracking-widest">{user.role} Account</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-500 flex items-center gap-1">
                      <Phone size={10} /> WhatsApp Number
                    </label>
                    <input 
                      type="tel" 
                      value={profileWhatsapp}
                      onChange={(e) => setProfileWhatsapp(e.target.value)}
                      className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-500 flex items-center gap-1">
                      <Lock size={10} /> New Password (Optional)
                    </label>
                    <input 
                      type="password" 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Leave blank to keep current"
                      className="w-full rounded-xl border-2 border-purple-900/50 bg-[#0a0a0a] p-3 text-white outline-none focus:border-purple-500"
                    />
                  </div>

                  <button 
                    onClick={handleUpdateProfile}
                    className="w-full rounded-xl bg-purple-600 py-4 font-black uppercase tracking-widest text-white hover:bg-purple-500 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Top Up Modal */}
      {/* Reseller Dashboard Modal */}
      <AnimatePresence>
        {showResellerDash && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-3xl border-4 border-purple-600 bg-[#111] p-8 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="rounded-2xl bg-purple-600 p-3 text-white">
                    <ShieldCheck size={28} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Reseller Dashboard</h2>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Tier: <span className="text-purple-500">{user.resellerTier || 'Standard'}</span></p>
                  </div>
                </div>
                <button onClick={() => setShowResellerDash(false)} className="text-gray-500 hover:text-white transition-colors">
                  <X size={32} />
                </button>
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                {/* Stats */}
                <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                    <div className="mb-2 flex items-center justify-between">
                      <TrendingUp className="text-green-500" size={24} />
                    </div>
                    <div className="text-3xl font-black text-white">Rp {db?.resellerActions.filter(a => a.resellerName === user.username).reduce((acc, a) => acc + a.price, 0).toLocaleString('id-ID')}</div>
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-widest">Total Sales</div>
                  </div>
                  <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                    <div className="mb-2 flex items-center justify-between">
                      <Award className="text-purple-500" size={24} />
                    </div>
                    <div className="text-3xl font-black text-white">{getResellerDiscount()}%</div>
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-widest">Tier Discount</div>
                  </div>
                </div>

                {/* API Info */}
                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white">API Access</h3>
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-gray-500">Your API Key</label>
                      <div className="flex items-center justify-between rounded-xl bg-[#111] p-3">
                        <code className="text-xs text-purple-400">{apiKey}</code>
                        <button onClick={() => { navigator.clipboard.writeText(apiKey); Swal.fire({ icon: 'success', title: 'Copied!', toast: true, position: 'top-end', timer: 2000, showConfirmButton: false, background: '#1a1a1a', color: '#fff' }); }} className="text-gray-500 hover:text-white"><RefreshCw size={14} /></button>
                      </div>
                    </div>
                    <button 
                      onClick={() => setShowApiDoc(true)}
                      className="w-full rounded-xl border-2 border-purple-600 py-2 text-xs font-black uppercase tracking-widest text-white hover:bg-purple-600/20"
                    >
                      View API Docs
                    </button>
                  </div>
                </div>

                {/* Recent Sales */}
                <div className="lg:col-span-3 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-4 text-lg font-black uppercase text-white">Recent Sales</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-purple-900/20 text-[10px] font-black uppercase text-gray-500">
                          <th className="pb-3">Date</th>
                          <th className="pb-3">Target User</th>
                          <th className="pb-3">Product</th>
                          <th className="pb-3">Price</th>
                          <th className="pb-3">Key</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {db?.resellerActions.filter(a => a.resellerName === user.username).slice(0, 10).map((action) => (
                          <tr key={action.id} className="border-b border-purple-900/10 last:border-0">
                            <td className="py-3 text-gray-400">{new Date(action.date).toLocaleDateString()}</td>
                            <td className="py-3 font-bold text-white">{action.targetUser}</td>
                            <td className="py-3 text-gray-400">{action.productName}</td>
                            <td className="py-3 font-black text-purple-500">Rp {action.price.toLocaleString('id-ID')}</td>
                            <td className="py-3">
                              <code className="rounded bg-purple-900/20 px-2 py-1 text-purple-400">{action.key.substring(0, 8)}...</code>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Top Up Modal */}
      <AnimatePresence>
        {showTopUpModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border-4 border-purple-600 bg-[#111] p-8 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Top Up <span className="text-purple-500">Balance</span></h2>
                <button onClick={() => setShowTopUpModal(false)} className="text-gray-500 hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div className="rounded-2xl bg-purple-900/20 p-4 text-center">
                  <div className="text-[10px] font-black uppercase text-gray-500 tracking-widest mb-1">Current Balance</div>
                  <div className="text-2xl font-black text-white">Rp {user.balance.toLocaleString('id-ID')}</div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest">Amount (Min Rp 10.000)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-purple-500">Rp</span>
                    <input 
                      type="number" 
                      value={topUpAmount}
                      onChange={(e) => setTopUpAmount(e.target.value === "" ? "" : parseInt(e.target.value))}
                      className="w-full rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] py-4 pl-12 pr-4 text-xl font-black text-white outline-none focus:border-purple-500"
                      placeholder="10000"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {[10000, 25000, 50000, 100000].map((amt) => (
                      <button 
                        key={amt}
                        onClick={() => setTopUpAmount(amt)}
                        className={cn(
                          "flex-1 rounded-xl border-2 py-2 text-xs font-black transition-all",
                          topUpAmount === amt ? "border-purple-600 bg-purple-600 text-white" : "border-purple-900/30 bg-[#0a0a0a] text-gray-500 hover:border-purple-500"
                        )}
                      >
                        {amt.toLocaleString('id-ID')}
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={handleTopUp}
                  className="w-full rounded-2xl bg-purple-600 py-4 font-black uppercase tracking-widest text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:bg-purple-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                >
                  Generate QRIS
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* API Documentation Modal */}
      <AnimatePresence>
        {showApiDoc && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-3xl border-4 border-purple-600 bg-[#111] p-8 shadow-[15px_15px_0px_0px_rgba(147,51,234,1)]"
            >
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-purple-600 p-2 text-white">
                    <RefreshCw size={24} />
                  </div>
                  <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Reseller <span className="text-purple-500">API</span> Docs</h2>
                </div>
                <button onClick={() => setShowApiDoc(false)} className="text-gray-500 hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-8">
                <div className="rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                  <h3 className="mb-2 text-sm font-black uppercase text-purple-400">Your API Key</h3>
                  <div className="flex items-center gap-3 rounded-xl bg-[#111] p-3 border border-purple-900/30">
                    <code className="flex-1 font-mono text-sm text-white">{apiKey}</code>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(apiKey);
                        Swal.fire({ icon: 'success', title: 'Copied!', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500, background: '#1a1a1a', color: '#fff' });
                      }}
                      className="text-purple-500 hover:text-purple-400"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-black uppercase text-white">Endpoints</h3>
                  
                  <div className="space-y-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-blue-600 px-2 py-1 text-[10px] font-black text-white">GET</span>
                      <code className="text-xs font-bold text-gray-300">{baseUrl}/api/v1/products</code>
                    </div>
                    <p className="text-sm text-gray-400">Get all products and pricing.</p>
                  </div>

                  <div className="space-y-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-green-600 px-2 py-1 text-[10px] font-black text-white">POST</span>
                      <code className="text-xs font-bold text-gray-300">{baseUrl}/api/v1/reseller/buy</code>
                    </div>
                    <pre className="rounded-xl bg-[#111] p-3 text-[10px] text-purple-400">
{`{
  "product_id": "PROD-123",
  "plan": "30 Days",
  "target_user": "customer_name"
}`}
                    </pre>
                  </div>

                  <div className="space-y-4 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] p-6">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-blue-600 px-2 py-1 text-[10px] font-black text-white">GET</span>
                      <code className="text-xs font-bold text-gray-300">{baseUrl}/api/v1/transaction/:id</code>
                    </div>
                    <p className="text-sm text-gray-400">Check transaction status and get keys.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
