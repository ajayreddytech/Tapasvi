import { motion } from "framer-motion";

/** A glowing crescent moon used for the brand mark and the sign-in hero. */
export default function Moon({ size = 40, float = false }: { size?: number; float?: boolean }) {
  return (
    <motion.div
      aria-hidden="true"
      className="moon-glow relative shrink-0"
      style={{ width: size, height: size }}
      animate={float ? { y: [0, -10, 0] } : undefined}
      transition={float ? { duration: 6, repeat: Infinity, ease: "easeInOut" } : undefined}
    >
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-gold via-saffron to-ember" />
      <div className="absolute rounded-full bg-night" style={{ width: "82%", height: "82%", top: "-8%", left: "30%" }} />
    </motion.div>
  );
}
