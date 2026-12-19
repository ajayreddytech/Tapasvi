import Starfield from "./Starfield";

/** Dark night backdrop: drifting glow orbs under a twinkling starfield. */
export default function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-20 overflow-hidden bg-night">
      <span className="orb orb-a" />
      <span className="orb orb-b" />
      <span className="orb orb-c" />
      <Starfield />
    </div>
  );
}
