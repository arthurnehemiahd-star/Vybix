
import { initializeApp } from httpswww.gstatic.comfirebasejs10.13.0firebase-app.js;
import { getAuth } from httpswww.gstatic.comfirebasejs10.13.0firebase-auth.js;
import { getFirestore } from httpswww.gstatic.comfirebasejs10.13.0firebase-firestore.js;

const firebaseConfig = {
  apiKey AIzaSyBPeBALBrvRuHuvJzDD-_hDbiBNn-x0ZFk,
  authDomain vybix-246b0.firebaseapp.com,
  projectId vybix-246b0,
  storageBucket vybix-246b0.firebasestorage.app,
  messagingSenderId 20611740422,
  appId 120611740422webb21f25280ddaa59593a487,
  measurementId G-ZTTB0WCPHB
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
