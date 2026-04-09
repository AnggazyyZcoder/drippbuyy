import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // JSONBin Proxy Endpoints
  const JSONBIN_API_URL = "https://api.jsonbin.io/v3/b";
  const API_KEY = "$2a$10$V81.IUz4ZM3ur1HlER72VeKu41xDZcdkYLPGG4EjtsLZ5tr4F9UcS"; 
  const BIN_ID = "69d6e17e36566621a89183de"; 

  // Middleware to set Cache-Control
  app.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
  });

  app.get("/api/db", async (req, res) => {
    try {
      if (!API_KEY || !BIN_ID) {
        return res.status(500).json({ error: "JSONBin credentials not configured" });
      }
      const response = await axios.get(`${JSONBIN_API_URL}/${BIN_ID}/latest`, {
        headers: { "X-Master-Key": API_KEY },
      });
      res.json(response.data.record);
    } catch (error: any) {
      console.error("Error fetching from JSONBin:", error.message);
      res.status(error.response?.status || 500).json({ error: error.message });
    }
  });

  app.put("/api/db", async (req, res) => {
    try {
      if (!API_KEY || !BIN_ID) {
        return res.status(500).json({ error: "JSONBin credentials not configured" });
      }
      const response = await axios.put(`${JSONBIN_API_URL}/${BIN_ID}`, req.body, {
        headers: {
          "Content-Type": "application/json",
          "X-Master-Key": API_KEY,
        },
      });
      res.json(response.data.record);
    } catch (error: any) {
      console.error("Error updating JSONBin:", error.message);
      res.status(error.response?.status || 500).json({ error: error.message });
    }
  });

  // API v1 Endpoints
  app.get("/api/v1/transaction/:id", async (req, res) => {
    try {
      if (!API_KEY || !BIN_ID) {
        return res.status(500).json({ error: "JSONBin credentials not configured" });
      }
      const response = await axios.get(`${JSONBIN_API_URL}/${BIN_ID}/latest`, {
        headers: { "X-Master-Key": API_KEY },
      });
      const db = response.data.record;
      const transaction = db.transactions.find((t: any) => t.id === req.params.id);

      if (transaction) {
        res.json({
          status: true,
          result: transaction
        });
      } else {
        res.status(404).json({
          status: false,
          message: "Transaction not found"
        });
      }
    } catch (error: any) {
      res.status(500).json({ status: false, error: error.message });
    }
  });

  app.get("/api/v1/products", async (req, res) => {
    try {
      if (!API_KEY || !BIN_ID) {
        return res.status(500).json({ error: "JSONBin credentials not configured" });
      }
      const response = await axios.get(`${JSONBIN_API_URL}/${BIN_ID}/latest`, {
        headers: { "X-Master-Key": API_KEY },
      });
      const db = response.data.record;
      res.json({
        status: true,
        result: db.products
      });
    } catch (error: any) {
      res.status(500).json({ status: false, error: error.message });
    }
  });

  // Pakasir QRIS Endpoints
  const PAKASIR_API_KEY = "9tHW5B1be5xBJdP4WkMLTdfTMelSmUC9";
  const PAKASIR_PROJECT = "anggazyy"; // Slug
  const PAKASIR_URL = "https://app.pakasir.com/api";

  app.post("/api/qris/create", async (req, res) => {
    const { amount, reference } = req.body;
    try {
      if (!PAKASIR_API_KEY || !PAKASIR_PROJECT) {
        return res.status(500).json({ error: "Konfigurasi Pakasir (API Key/Slug) belum diisi di Settings." });
      }

      console.log(`Creating Pakasir QRIS: OrderID=${reference}, Amount=${amount}, Project=${PAKASIR_PROJECT}`);
      const response = await axios.post(`${PAKASIR_URL}/transactioncreate/qris`, {
        project: PAKASIR_PROJECT,
        order_id: reference,
        amount: Math.round(amount),
        api_key: PAKASIR_API_KEY
      }, { timeout: 15000 });

      if (response.data && response.data.payment) {
        const p = response.data.payment;
        res.json({
          status: "success",
          qr_data: p.payment_number || p.paymentNumber || p.qr || `https://app.pakasir.com/pay/${PAKASIR_PROJECT}/${Math.round(amount)}?order_id=${reference}&qris_only=1`,
          payment_url: `https://app.pakasir.com/pay/${PAKASIR_PROJECT}/${Math.round(amount)}?order_id=${reference}&qris_only=1`,
          amount: p.amount,
          total_payment: p.total_payment,
          expired_at: p.expired_at
        });
      } else {
        res.status(400).json({ 
          status: "error", 
          message: "Respon tidak valid dari Pakasir",
          details: response.data 
        });
      }
    } catch (error: any) {
      console.error("Pakasir API Error:", error.response?.data || error.message);
      res.status(500).json({ 
        error: "Gagal membuat transaksi", 
        message: error.response?.data?.message || error.message 
      });
    }
  });

  app.get("/api/qris/check/:reference", async (req, res) => {
    const { reference } = req.params;
    const { amount } = req.query;

    try {
      if (!PAKASIR_API_KEY || !PAKASIR_PROJECT) {
        return res.status(500).json({ error: "Konfigurasi Pakasir belum lengkap" });
      }

      console.log(`Checking Pakasir Status: OrderID=${reference}, Amount=${amount}, Project=${PAKASIR_PROJECT}`);
      const response = await axios.get(`${PAKASIR_URL}/transactiondetail`, {
        params: {
          project: PAKASIR_PROJECT,
          amount: Math.round(Number(amount)),
          order_id: reference,
          api_key: PAKASIR_API_KEY
        },
        timeout: 15000
      });

      if (response.data && response.data.transaction) {
        res.json({
          status: "success",
          data: {
            status: response.data.transaction.status === "completed" ? "PAID" : "PENDING"
          }
        });
      } else {
        res.status(404).json({ status: "error", message: "Transaksi tidak ditemukan di Pakasir" });
      }
    } catch (error: any) {
      console.error("Pakasir Check Error:", error.response?.data || error.message);
      res.status(500).json({ error: "Gagal mengecek status pembayaran" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
