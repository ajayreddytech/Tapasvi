"use client";

import dynamic from "next/dynamic";

// The app talks to Firebase and the browser (GPS, storage), so it renders on the client only.
const Home = dynamic(() => import("@/components/Home"), { ssr: false, loading: () => null });

export default function Page() {
  return <Home />;
}
