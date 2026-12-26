```javascript
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBPeBALBrvRuHuvJzDD-_HhDbiBNn-x0ZFk",
  authDomain: "vybix-246b0.firebaseapp.com",
  projectId: "vybix-246b0",
  storageBucket: "vybix-246b0.firebasestorage.app",
  messagingSenderId: "20611740422",
  appId: "1:20611740422:web:b21f25280ddaa59593a487",
  measurementId: "G-ZTTB0WCPHB"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
```