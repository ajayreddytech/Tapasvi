"use client";

import { motion } from "framer-motion";
import Moon from "./Moon";
import { useStore } from "@/lib/store";

export default function LoginView() {
  const { signIn } = useStore();
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
      className="glass flex flex-col items-center px-6 py-12 text-center"
    >
      <Moon size={96} float />
      <h2 className="mt-8 font-display text-3xl font-semibold text-gradient">Begin your practice</h2>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        Sign in to see your next Ekadashi or festival for where you are, with exact timings, and to keep a
        quiet record of your vrats.
      </p>
      <motion.button whileTap={{ scale: 0.97 }} onClick={signIn} className="btn-primary mt-8 w-full max-w-xs">
        Continue with Google
      </motion.button>
    </motion.section>
  );
}
