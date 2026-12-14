import { Outlet } from "react-router";

export default function MainLayout() {
  return (
    <>
      <main>
        <Outlet />
      </main>
      <footer>Footer (P1-02)</footer>
    </>
  );
}