import { useEffect, useRef } from "preact/hooks";

/** Background toy: follows the pointer and fires on any click, anywhere on the page. */
export default function Spaceship() {
  const shipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ship = shipRef.current!;
    const rotator = ship.firstElementChild as HTMLElement;
    let x = ship.offsetLeft;
    let target = x + ship.offsetWidth / 2;
    let raf = 0;
    let lastStep = 1;

    const tick = () => {
      const max = (ship.parentElement?.clientWidth ?? innerWidth) -
        ship.offsetWidth;
      const goal = Math.max(0, Math.min(max, target - ship.offsetWidth / 2));
      const step = Math.max(-4, Math.min(4, goal - x));
      raf = requestAnimationFrame(tick);
      if (!step && !lastStep) return;
      lastStep = step;
      x += step;
      ship.style.left = `${x}px`;
      rotator.style.transform = `rotate(${step * 2.5}deg)`;
    };
    const onMove = (e: PointerEvent) => target = e.clientX;
    const onDown = (e: PointerEvent) => {
      target = e.clientX;
      const laser = document.createElement("div");
      laser.className = "space-laser";
      laser.style.left = `${x + ship.offsetWidth / 2}px`;
      ship.parentElement?.append(laser);
      setTimeout(() => laser.remove(), 450);
    };

    raf = requestAnimationFrame(tick);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div id="spaceship-container" aria-hidden="true">
      <div id="spaceship" ref={shipRef}>
        <div id="rotate-container">
          <img
            src="/imgs/usa-spaceship-xs.webp"
            height={50}
            width={50}
            alt=""
          />
          <div class="fire-container">
            <div class="red flame"></div>
            <div class="orange flame"></div>
            <div class="yellow flame"></div>
            <div class="white flame"></div>
            <div class="blue circle"></div>
            <div class="black circle"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
