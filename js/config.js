// ====== PEGA AQUÍ TUS CREDENCIALES ======
const SUPABASE_URL = 'https://dvhqcmkupgvkcgizksrd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9iBoBbBRnEIQfFOvcmUafw_VHsXNtmQ';

const firebaseConfig = {
  apiKey: "AIzaSyAxwSOyiLTFCapzK05mfAVNQyAqVuJ9VbA",
  authDomain: "aves-trazabilidad.firebaseapp.com",
  projectId: "aves-trazabilidad",
  storageBucket: "aves-trazabilidad.firebasestorage.app",
  messagingSenderId: "987240271298",
  appId: "1:987240271298:web:ca929a2855528c892f5a5b"
};
// ========================================

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
firebase.initializeApp(firebaseConfig);
const fs = firebase.firestore();
