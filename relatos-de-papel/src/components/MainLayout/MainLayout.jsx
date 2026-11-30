import { Outlet } from "react-router";

export default function MainLayout() {
  return (
    <>
      <header>Menú (P1-02)</header>
      <main>
        <Outlet />
      </main>
      <footer>Footer (P1-02)</footer>
    </>
  );
}