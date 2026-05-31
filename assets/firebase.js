/**
 * ============================================================
 *  MADRASAH SYSTEM — FIREBASE CONFIG
 *  এই ফাইল সব পেজে লোড হয়
 *  শুধু firebaseConfig অংশটা আপনার নিজের config দিয়ে বদলান
 * ============================================================
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, doc, addDoc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// ── আপনার Firebase Config ────────────────────────────────────
const firebaseConfig = {
  apiKey:            "AIzaSyCDqo6CM8m_SDOfSgDEbnFOSqjsi8zdjws",
  authDomain:        "madrasah-manarul-huda.firebaseapp.com",
  projectId:         "madrasah-manarul-huda",
  storageBucket:     "madrasah-manarul-huda.firebasestorage.app",
  messagingSenderId: "361447434826",
  appId:             "1:361447434826:web:a5713edba7df2c57dc14b3",
  measurementId:     "G-JDGQSHS486"
};

// ── Initialize ───────────────────────────────────────────────
const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);
const auth = getAuth(app);

// ── Export করা functions — সব পেজে ব্যবহার হবে ─────────────
export {
  db, auth,
  collection, doc, addDoc, getDoc, getDocs, setDoc,
  updateDoc, deleteDoc, query, where, orderBy,
  onSnapshot, serverTimestamp,
  signInWithEmailAndPassword, signOut,
  onAuthStateChanged, createUserWithEmailAndPassword
};

// ── Firestore Collections ────────────────────────────────────
// সব collection-এর নাম এক জায়গায় — ভুল spelling এড়াতে
export const COLLECTIONS = {
  STUDENTS:    "students",
  ATTENDANCE:  "attendance",
  FEES:        "fees",
  RESULTS:     "results",
  ADMISSIONS:  "admissions",
  TEACHERS:    "teachers",
  NOTICES:     "notices",
  USERS:       "users",
};

// ── Helper Functions ─────────────────────────────────────────

// আজকের তারিখ YYYY-MM-DD format-এ
export function todayDate() {
  return new Date().toISOString().split('T')[0];
}

// বাংলা তারিখ format
export function formatDateBN(dateStr) {
  if (!dateStr) return '';
  const months = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
  const d = new Date(dateStr);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

// সংখ্যাকে বাংলায় রূপান্তর
export function toBN(num) {
  const bn = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
  return String(num).replace(/[0-9]/g, d => bn[d]);
}

// টাকার format — ৳ ১,৫০০
export function formatTaka(amount) {
  return '৳ ' + Number(amount).toLocaleString('en-IN');
}

// Auth state check — login না থাকলে login page-এ redirect
export function requireAuth(allowedRoles = []) {
  return new Promise((resolve, reject) => {
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        window.location.href = '/erp/login.html';
        reject('not authenticated');
        return;
      }
      // User role check
      const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (allowedRoles.length > 0 && !allowedRoles.includes(userData.role)) {
          window.location.href = '/erp/login.html';
          reject('unauthorized');
          return;
        }
        resolve({ user, ...userData });
      } else {
        resolve({ user, role: 'admin' }); // fallback
      }
    });
  });
}

// Loading indicator
export function showLoading(containerId) {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = `
    <div style="text-align:center;padding:40px;color:var(--text3)">
      <div class="spinner"></div>
      <p style="font-family:var(--fn);margin-top:12px">লোড হচ্ছে...</p>
    </div>`;
}

// Error message
export function showError(containerId, msg) {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = `
    <div style="text-align:center;padding:40px;color:var(--red-txt);font-family:var(--fn)">${msg}</div>`;
}

// Success toast
export function showToast(msg, type = 'success') {
  const colors = { success: 'var(--green-txt)', error: 'var(--red-txt)', info: 'var(--blue-txt)' };
  const toast = document.createElement('div');
  toast.style.cssText = `
    position:fixed;bottom:24px;right:24px;z-index:9999;
    background:#fff;border:0.5px solid var(--border);
    border-left:3px solid ${colors[type]};
    border-radius:10px;padding:14px 20px;
    font-family:var(--fn);font-size:14px;color:var(--text);
    box-shadow:0 4px 20px rgba(0,0,0,0.1);
    animation:slideIn 0.3s ease;max-width:320px;
  `;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// ── Session Timeout: ৮ ঘণ্টা পর auto logout ──────────────
(function() {
  const SESSION_DURATION = 8 * 60 * 60 * 1000; // 8 hours
  const SESSION_KEY = 'session_start';

  function checkSession() {
    const start = parseInt(localStorage.getItem(SESSION_KEY) || '0');
    if (start && Date.now() - start > SESSION_DURATION) {
      localStorage.removeItem(SESSION_KEY);
      // Firebase signOut
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js')
        .then(({getAuth, signOut}) => {
          signOut(getAuth()).then(() => {
            if (!window.location.pathname.includes('login')) {
              window.location.href = 'login.html';
            }
          });
        });
    }
  }

  // Session শুরু হলে time save করি
  function startSession() {
    if (!localStorage.getItem(SESSION_KEY)) {
      localStorage.setItem(SESSION_KEY, Date.now().toString());
    }
  }

  // প্রতি মিনিটে check করি
  setInterval(checkSession, 60000);
  checkSession();

  // ERP page load হলে session start
  if (window.location.pathname.includes('/erp/') ||
      window.location.pathname.includes('/admin/')) {
    startSession();
  }
})();
