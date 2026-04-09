import axios from "axios";
import { DatabaseSchema } from "../types";

const API_BASE = "/api/db";

export const api = {
  getDb: async (): Promise<DatabaseSchema> => {
    const response = await axios.get(API_BASE);
    return response.data;
  },
  updateDb: async (data: DatabaseSchema): Promise<DatabaseSchema> => {
    const response = await axios.put(API_BASE, data);
    return response.data;
  },
};

// Initial data structure if the bin is empty
export const INITIAL_DB: DatabaseSchema = {
  users: [
    { 
      username: "admin", 
      password: "adminpassword", 
      balance: 999999, 
      role: "admin",
      securityQuestion: "What is your pet's name?",
      securityAnswer: "drip"
    }
  ],
  products: [],
  promos: [],
  transactions: [],
  settings: {
    runningText: "WELCOME TO DRIP CLIENT - BEST CHEAT PROVIDER",
    runningTextOn: true,
    resetKeyOn: true,
    qrisActive: true,
    resellerDiscounts: {
      Silver: 5,
      Gold: 10,
      Platinum: 15
    },
    apkDownloadLink: "https://www.mediafire.com",
    apkVersion: "1.0.0"
  },
  notifications: [
    {
      id: "1",
      title: "Welcome to Drip Client!",
      message: "Thank you for joining our community. Enjoy our premium services.",
      date: new Date().toISOString(),
      type: "success"
    }
  ],
  resellerActions: [],
  reviews: [],
  flashSales: [],
};
