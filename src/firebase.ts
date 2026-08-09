import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDocFromServer 
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBtCM6TF939rfCXkc2zE3bwWeDCGOwtlag",
  authDomain: "query-lens-fa240.firebaseapp.com",
  projectId: "query-lens-fa240",
  storageBucket: "query-lens-fa240.firebasestorage.app",
  messagingSenderId: "917122619171",
  appId: "1:917122619171:web:2108a140fcefeed10b1e96"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Test connection on app load
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error: any) {
    if (error?.message?.includes('offline')) {
      console.warn("Firebase client is offline. Check network connection.");
    }
  }
}
testConnection();
