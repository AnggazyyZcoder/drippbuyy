import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShoppingCart, ShieldCheck, Zap, Star, 
  ChevronRight, MessageCircle, ShoppingBag,
  Store, Info, AlertCircle
} from "lucide-react";
import { DatabaseSchema, Product, User, Promo } from "../types";
import { cn } from "../lib/utils";
import Swal from "sweetalert2";

interface StorefrontProps {
  db: DatabaseSchema | null;
  onRefresh: () => void;
}

export default function Storefront({ db, onRefresh }: StorefrontProps) {
  const { resellerName } = useParams<{ resellerName: string }>();
  const [reseller, setReseller] = useState<User | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedPlanIndex, setSelectedPlanIndex] = useState(0);

  useEffect(() => {
    if (db && resellerName) {
      const found = db.users.find(u => u.username.toLowerCase() === resellerName.toLowerCase() && u.role === 'reseller');
      setReseller(found || null);
    }
  }, [db, resellerName]);

  if (!db) return <div className="flex h-screen items-center justify-center bg-[#0a0a0a] text-purple-500 font-black">LOADING DB...</div>;

  if (!reseller) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0a0a0a] p-4 text-center">
        <div className="mb-6 rounded-full bg-red-900/20 p-8">
          <AlertCircle size={64} className="text-red-500" />
        </div>
        <h1 className="text-4xl font-black uppercase tracking-tighter text-white">Store Not Found</h1>
        <p className="mt-2 text-gray-500 uppercase font-bold tracking-widest text-sm">The reseller storefront you are looking for does not exist.</p>
        <Link to="/login" className="mt-8 rounded-xl bg-purple-600 px-8 py-3 font-black uppercase tracking-widest text-white">Back to Home</Link>
      </div>
    );
  }

  const storeSettings = reseller.storeSettings || {
    storeName: `${reseller.username}'s Store`,
    storeLogo: "https://picsum.photos/seed/drip/200/200",
    storeDescription: "Premium Cheat Provider - Best Quality & Security"
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Reseller Header */}
      <header className="sticky top-0 z-50 border-b-4 border-purple-600 bg-[#111]/80 backdrop-blur-md px-4 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-4">
            <img 
              src={storeSettings.storeLogo} 
              alt={storeSettings.storeName} 
              className="h-12 w-12 rounded-xl border-2 border-purple-500 object-cover"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="text-xl font-black uppercase tracking-tighter text-white">{storeSettings.storeName}</h1>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Official Reseller</span>
              </div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <a href={`https://wa.me/${reseller.whatsapp}`} target="_blank" className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-gray-400 hover:text-purple-500 transition-colors">
              <MessageCircle size={16} />
              Contact
            </a>
            <Link to="/login" className="rounded-xl border-2 border-purple-600 bg-purple-600/10 px-6 py-2 text-xs font-black uppercase tracking-widest text-purple-500 hover:bg-purple-600 hover:text-white transition-all">
              Login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 md:p-8">
        {/* Store Banner */}
        <div className="relative mb-12 overflow-hidden rounded-[40px] border-4 border-purple-600 bg-[#111] p-8 md:p-16">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="relative z-10 max-w-2xl">
            <h2 className="mb-4 text-5xl font-black uppercase tracking-tighter text-white md:text-7xl">
              Welcome to <span className="text-purple-500">Our Store</span>
            </h2>
            <p className="mb-8 text-lg font-bold text-gray-400 uppercase tracking-wide">
              {storeSettings.storeDescription}
            </p>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-3 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] px-6 py-3">
                <ShieldCheck className="text-green-500" size={20} />
                <span className="text-xs font-black uppercase tracking-widest text-white">Verified Seller</span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border-2 border-purple-900/50 bg-[#0a0a0a] px-6 py-3">
                <Zap className="text-yellow-500" size={20} />
                <span className="text-xs font-black uppercase tracking-widest text-white">Instant Delivery</span>
              </div>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        <h2 className="mb-8 text-3xl font-black uppercase tracking-tighter text-white flex items-center gap-3">
          <ShoppingBag className="text-purple-500" size={32} />
          Our <span className="text-purple-500 underline decoration-4 underline-offset-8">Products</span>
        </h2>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {db.products.map((product) => (
            <motion.div
              key={product.id}
              whileHover={{ y: -10 }}
              className="group relative overflow-hidden rounded-3xl border-4 border-purple-600 bg-[#111] p-4 shadow-[10px_10px_0px_0px_rgba(147,51,234,0.2)] transition-all hover:shadow-[15px_15px_0px_0px_rgba(147,51,234,0.4)]"
            >
              <div className="relative mb-4 aspect-video overflow-hidden rounded-2xl border-2 border-purple-900/50">
                <img 
                  src={product.image} 
                  alt={product.name} 
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-3 left-3 flex items-center gap-2">
                  <span className={cn(
                    "rounded-lg px-3 py-1 text-[10px] font-black uppercase tracking-widest border",
                    product.status === 'UNDETECTED' ? 'bg-green-600/20 text-green-500 border-green-500/30' :
                    product.status === 'TESTING' ? 'bg-yellow-600/20 text-yellow-500 border-yellow-500/30' :
                    product.status === 'UPDATING' ? 'bg-blue-600/20 text-blue-500 border-blue-500/30' :
                    'bg-red-600/20 text-red-500 border-red-500/30'
                  )}>
                    {product.status}
                  </span>
                </div>
              </div>

              <h3 className="mb-2 text-2xl font-black uppercase tracking-tighter text-white">{product.name}</h3>
              <p className="mb-6 text-sm text-gray-500 line-clamp-2 uppercase font-bold tracking-tight">{product.description}</p>
              
              <div className="mb-8 space-y-2">
                {product.features.slice(0, 3).map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-400">
                    <ChevronRight size={14} className="text-purple-500" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => {
                  Swal.fire({
                    title: 'Contact Reseller',
                    text: `Please contact ${reseller.username} to purchase this product.`,
                    icon: 'info',
                    showCancelButton: true,
                    confirmButtonText: 'Chat WhatsApp',
                    confirmButtonColor: '#25D366',
                    background: '#1a1a1a',
                    color: '#fff'
                  }).then((result) => {
                    if (result.isConfirmed) {
                      window.open(`https://wa.me/${reseller.whatsapp}?text=Halo ${reseller.username}, saya ingin membeli ${product.name}`, '_blank');
                    }
                  });
                }}
                className="w-full rounded-2xl bg-purple-600 py-4 font-black uppercase tracking-widest text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:bg-purple-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
              >
                Buy Now
              </button>
            </motion.div>
          ))}
        </div>
      </main>

      <footer className="mt-20 border-t-4 border-purple-900/20 bg-[#111] p-12 text-center">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-col items-center gap-4">
            <img 
              src={storeSettings.storeLogo} 
              alt={storeSettings.storeName} 
              className="h-16 w-16 rounded-2xl border-2 border-purple-500 object-cover"
              referrerPolicy="no-referrer"
            />
            <h3 className="text-2xl font-black uppercase tracking-tighter text-white">{storeSettings.storeName}</h3>
            <p className="max-w-md text-sm font-bold text-gray-500 uppercase tracking-widest">
              {storeSettings.storeDescription}
            </p>
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-600">
            &copy; {new Date().getFullYear()} {storeSettings.storeName} Powered by Drip Client.
          </p>
        </div>
      </footer>
    </div>
  );
}
