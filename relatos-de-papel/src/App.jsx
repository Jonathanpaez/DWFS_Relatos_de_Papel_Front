import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router";
import MainLayout from "./components/MainLayout/MainLayout.jsx";
import ShopLayout from "./components/ShopLayout/ShopLayout.jsx";
import PrivateRoute from "./components/PrivateRoute/PrivateRoute.jsx";
import Landing from "./views/Landing.jsx";
import Login from "./views/Login.jsx";
import ForgotPassword from "./views/ForgotPassword.jsx";
import Home from "./views/Home.jsx";
import BookDetail from "./views/BookDetail.jsx";
import Cart from "./views/Cart.jsx";
import Checkout from "./views/Checkout.jsx";
import Profile from "./views/Profile.jsx";
import NotFound from "./views/NotFound.jsx";
import Loader from "./components/Loader/Loader.jsx";

// Área administrativa (antes el proyecto relatos-admin). Se carga aparte, solo
// cuando alguien entra en /admin, para no engordar la tienda.
const AdminApp = lazy(() => import("./admin/AdminApp.jsx"));

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Administración: diseño propio y acceso del personal contra la API (server/server.js) */}
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<Loader />}>
            <AdminApp />
          </Suspense>
        }
      />

      <Route path="/" element={<MainLayout />}>
        <Route index element={<Landing />} />

        <Route element={<ShopLayout />}>
          <Route path="home" element={<Home />} />
          <Route path="books/:bookId" element={<BookDetail />} />
        </Route>

        <Route path="cart" element={<Cart />} />

        <Route element={<PrivateRoute />}>
          <Route path="checkout" element={<Checkout />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

