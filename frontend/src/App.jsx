import { Route, Routes, Navigate } from "react-router-dom";
import { useUserStore } from "./stores/useUserStore";
import { useEffect } from "react";

import HomePage from "./pages/HomePage";
import SignUpPage from "./pages/SignUpPage";
import LoginPage from "./pages/LoginPage";
import CategoryPage from "./pages/CategoryPage";
import AdminPage from "./pages/AdminPage";
import { useCartStore } from "./stores/useCartStore";
import CartPage from "./pages/CartPage";
import PurchaseSuccessPage from "./pages/PurchaseSuccessPage";
import PurchaseCancelPage from "./pages/PurchaseCancelPage";


import Navbar from "./components/Navbar";
import { Toaster } from "react-hot-toast";
import LoadingSpinner from "./components/LoadingSpinner";

function App() {
  const {user, checkAuth, checkingAuth} = useUserStore();
  const {getCartItems} = useCartStore();
  
  // const adminPreview = true;
  // const canAccessAdmin = adminPreview || user?.role === "admin";

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if(!user) return;
      getCartItems();
  }, [getCartItems, user]);

  if (checkingAuth) return <LoadingSpinner />;

  return (
    <div className='min-h-screen bg-white text-gray-900 relative overflow-hidden'>
      <div className='absolute inset-0 overflow hidden'>
        <div className='absolute inset-0'>
          <div className='absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-[radial-gradient(ellipse_at_top,_rgba(249,115,22,0.12)_0%,_rgba(255,237,213,0.08)_45%,_rgba(255,255,255,0)_100%)]' />
        </div>
      </div>

    <div className='relative z-50 pt-20'>
      
    <Navbar />
    <Routes>
      <Route path='/' element={<HomePage />} />
      <Route path='/signup' element={!user ? <SignUpPage /> : <Navigate to='/' />} />
      <Route path='/login' element={!user ? <LoginPage /> : <Navigate to='/' />} />
      <Route path='/secret-dashboard' element={user?.role === "admin" ? <AdminPage /> : <Navigate to='/login' />} />
      <Route path='/category/:category' element={ <CategoryPage/>} />
      <Route path='/cart' element={user ? <CartPage /> : <Navigate to='/login' />} />
      <Route path='/purchase-success' element={user ? <PurchaseSuccessPage /> : <Navigate to='/login' />} />
      <Route path='/purchase-cancel' element={user ? <PurchaseCancelPage /> : <Navigate to='/login' />} />
   </Routes>
    </div>
    <Toaster />
  </div>
  );
}

export default App;