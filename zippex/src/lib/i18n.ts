"use client";

import { useEffect, useState } from "react";

export type Lang = "en" | "or";

const STORAGE_KEY = "zippex_lang_v1";

export const TRANSLATIONS: Record<string, { en: string; or: string }> = {
  // Navigation & common
  shops: { en: "Shops", or: "ଦୁକାନ" },
  cart: { en: "Cart", or: "କାର୍ଟ" },
  orders: { en: "Orders", or: "ଅର୍ଡର" },
  logout: { en: "Logout", or: "ଲଗ୍‌ଆଉଟ୍" },
  open: { en: "Open", or: "ଖୋଲା" },
  closed: { en: "Closed", or: "ବନ୍ଦ" },
  online: { en: "Online", or: "ଅନ୍‌ଲାଇନ୍" },
  offline: { en: "Offline", or: "ଅଫ୍‌ଲାଇନ୍" },
  loginWithOtp: { en: "Login with OTP", or: "OTP ରେ ଲଗ୍‌ଇନ୍" },
  backHome: { en: "Back to home", or: "ମୁଖ୍ୟ ପୃଷ୍ଠାକୁ ଫେରନ୍ତୁ" },
  // Customer
  deliveryLocation: { en: "Delivery Location · Aul, Kendrapara", or: "ଡେଲିଭରି ସ୍ଥାନ · ଆଳି, କେନ୍ଦ୍ରାପଡ଼ା" },
  changePin: { en: "Change PIN", or: "ପିନ୍ ବଦଳାନ୍ତୁ" },
  availablePins: { en: "Available PINs:", or: "ଉପଲବ୍ଧ ପିନ୍ କୋଡ୍:" },
  noShopsTitle: { en: "No shops available for PIN", or: "ଏହି ପିନ୍ କୋଡ୍‌ରେ କୌଣସି ଦୁକାନ ନାହିଁ" },
  addToCart: { en: "+ Add", or: "+ କାର୍ଟରେ ଯୋଡ଼ନ୍ତୁ" },
  outOfStock: { en: "Out of stock", or: "ଷ୍ଟକ୍ ନାହିଁ" },
  browseMenu: { en: "Browse menu →", or: "ମେନୁ ଦେଖନ୍ତୁ →" },
  deliveryAddress: { en: "Delivery Address", or: "ଡେଲିଭରି ଠିକଣା" },
  villageSahi: { en: "Village / Sahi", or: "ଗ୍ରାମ / ସାହି" },
  landmark: { en: "Landmark", or: "ଚିହ୍ନ" },
  houseWard: { en: "House / Ward / Street", or: "ଘର ନଂ / ୱାର୍ଡ / ଗଳି" },
  paymentMethod: { en: "Payment Method", or: "ପେମେଣ୍ଟ ପଦ୍ଧତି" },
  codLabel: { en: "Cash on Delivery", or: "ଡେଲିଭରି ସମୟରେ ନଗଦ" },
  upiLabel: { en: "UPI Payment", or: "UPI ପେମେଣ୍ଟ" },
  placeCodOrder: { en: "Place COD Order", or: "COD ଅର୍ଡର କରନ୍ତୁ" },
  placeUpiOrder: { en: "Place UPI Order & Pay", or: "UPI ଅର୍ଡର କରନ୍ତୁ" },
  yourCart: { en: "Your Cart", or: "ଆପଣଙ୍କ କାର୍ଟ" },
  yourOrders: { en: "Your Orders", or: "ଆପଣଙ୍କ ଅର୍ଡର" },
  cancelOrder: { en: "Cancel Order", or: "ଅର୍ଡର ବାତିଲ୍" },
  // Shop
  liveOrders: { en: "Live Orders", or: "ଲାଇଭ୍ ଅର୍ଡର" },
  menu: { en: "Menu", or: "ମେନୁ" },
  orderHistory: { en: "Order History", or: "ଅର୍ଡର ଇତିହାସ" },
  acceptOrder: { en: "Accept Order", or: "ଅର୍ଡର ଗ୍ରହଣ କରନ୍ତୁ" },
  rejectOrder: { en: "Reject", or: "ବାତିଲ୍ କରନ୍ତୁ" },
  goOnline: { en: "Go Online (Open)", or: "ଖୋଲନ୍ତୁ (ଅନ୍‌ଲାଇନ୍)" },
  goOffline: { en: "Set Shop Closed", or: "ଦୁକାନ ବନ୍ଦ କରନ୍ତୁ" },
  // Driver
  availableOrders: { en: "Available Orders", or: "ଉପଲବ୍ଧ ଅର୍ଡର" },
  activeDeliveries: { en: "My Active Deliveries", or: "ମୋ ସକ୍ରିୟ ଡେଲିଭରି" },
  completedHistory: { en: "Completed History", or: "ସମ୍ପୂର୍ଣ୍ଣ ଇତିହାସ" },
  claimDelivery: { en: "Claim / Accept Delivery", or: "ଡେଲିଭରି ନିଅନ୍ତୁ" },
  markPickedUp: { en: "Mark Picked Up", or: "ପିକ୍‌ଅପ୍ ହୋଇଛି" },
  markDelivered: { en: "Mark Delivered", or: "ଡେଲିଭରି ସମ୍ପୂର୍ଣ୍ଣ" },
  collectCash: { en: "Collect Cash", or: "ନଗଦ ଆଦାୟ କରନ୍ତୁ" },
  // Admin
  adminCenter: { en: "Admin Control Center", or: "ଆଡମିନ୍ କଣ୍ଟ୍ରୋଲ୍ ସେଣ୍ଟର୍" },
  pinCodes: { en: "PIN Codes", or: "ପିନ୍ କୋଡ୍" },
  customersDrivers: { en: "Customers & Drivers", or: "ଗ୍ରାହକ ଓ ଡ୍ରାଇଭର" },
  salesReports: { en: "Sales Reports", or: "ବିକ୍ରୟ ରିପୋର୍ଟ" },
  settings: { en: "Settings", or: "ସେଟିଂସ୍" },
  // Category bilingual mapping
  catKirana: { en: "Kirana", or: "କିରାଣା" },
  catVegetables: { en: "Vegetables", or: "ପରିବା" },
  catFishEggs: { en: "Fish & Eggs", or: "ମାଛ ଓ ଅଣ୍ଡା" },
  catDairySweets: { en: "Dairy & Sweets", or: "ଦୁଧ ଓ ମିଠା" },
  catSnacks: { en: "Snacks", or: "ଜଳଖିଆ" },
  catHousehold: { en: "Household", or: "ଘରୋଇ ସାମଗ୍ରୀ" },
  // Landing
  heroTag: {
    en: "Fast delivery in Aul, Kendrapara (754219)",
    or: "ଆଳି, କେନ୍ଦ୍ରାପଡ଼ା (754219) ରେ ଦ୍ରୁତ ଡେଲିଭରି",
  },
  heroSub: {
    en: "Kirana, vegetables, fish, dairy & daily essentials from trusted local shops. COD & UPI supported.",
    or: "କିରାଣା, ପରିବା, ମାଛ, ଦୁଧ ଓ ଘରୋଇ ସାମଗ୍ରୀ ସ୍ଥାନୀୟ ଦୁକାନରୁ। COD ଓ UPI ଉପଲବ୍ଧ।",
  },
};

export function getStoredLang(): Lang {
  if (typeof window === "undefined") return "en";
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "or" ? "or" : "en";
  } catch {
    return "en";
  }
}

export function setStoredLang(lang: Lang): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore storage errors */
  }
  window.dispatchEvent(new Event("zippex-lang-change"));
}

export function tr(key: keyof typeof TRANSLATIONS | string, lang: Lang): string {
  const entry = TRANSLATIONS[key];
  if (!entry) return key;
  return entry[lang] || entry.en;
}

export function useLang(): [Lang, (next: Lang) => void] {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const sync = () => setLangState(getStoredLang());
    sync();
    window.addEventListener("zippex-lang-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("zippex-lang-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = (next: Lang) => {
    setLangState(next);
    setStoredLang(next);
  };

  return [lang, update];
}
