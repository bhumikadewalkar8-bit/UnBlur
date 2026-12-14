import { useEffect, useRef, useState } from "react";
import "./HeroOrbit.css";

const CARDS = [
  { title: "Confirmed", text: "What the client clearly said" },
  { title: "Missing info", text: "Gaps nobody mentioned" },
  { title: "Ambiguities", text: "Vague words, made visible" },
  { title: "Scope risks", text: "Creep, spotted early" },
  { title: "Questions", text: "Ask the right things" },
  { title: "Project brief", text: "One clear document" },
  { title: "Deliverables", text: "A checklist to build from" },
  { title: "Core features", text: "Prioritised and scoped" },
];

export default function HeroOrbit({ personSrc = "/portrait.png" }) {
  const [rotationStep, setRotationStep] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [radius, setRadius] = useState(280);
  const dragStartX = useRef(null);

  useEffect(() => {
    function updateRadius() {
      setRadius(window.matchMedia("(max-width: 700px)").matches ? 155 : 250);
    }

    updateRadius();
    window.addEventListener("resize", updateRadius);

    return () => window.removeEventListener("resize", updateRadius);
  }, []);

  useEffect(() => {
    if (isDragging || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setRotationStep((step) => step + 1);
    }, 3200);

    return () => window.clearTimeout(timeoutId);
  }, [rotationStep, isDragging]);

  function handlePointerDown(event) {
    if (event.button !== 0) return;

    dragStartX.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  }

  function handlePointerMove(event) {
    if (dragStartX.current === null) return;
    setDragX(event.clientX - dragStartX.current);
  }

  function handlePointerUp() {
    if (dragStartX.current === null) return;

    const distance = dragX;
    dragStartX.current = null;
    setIsDragging(false);

    if (Math.abs(distance) >= 80) {
      const direction = distance < 0 ? 1 : -1;
      setRotationStep((step) => step + direction);
    }

    setDragX(0);
  }

  function handlePointerCancel() {
    dragStartX.current = null;
    setIsDragging(false);
    setDragX(0);
  }

  function handleKeyDown(event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    setRotationStep((step) => step + direction);
  }

  const cardAngle = 360 / CARDS.length;
  const activeIndex = ((rotationStep % CARDS.length) + CARDS.length) % CARDS.length;
  const dragAngle = (dragX / radius) * (180 / Math.PI);

  return (
    <div className="orbit-scene">
      <div className="orbit-stage">
        <img className="orbit-person" src={personSrc} alt="" />

        <div
          className="swipe-deck"
          role="group"
          aria-label="Project feature cards"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          <div
            className={`swipe-cylinder${isDragging ? " is-dragging" : ""}`}
            style={{
              "--rotation": `${-rotationStep * cardAngle + dragAngle}deg`,
            }}
          >
            {CARDS.map((card, cardIndex) => {
              const relativeIndex = (cardIndex - activeIndex + CARDS.length) % CARDS.length;
              const distanceFromFront = Math.min(relativeIndex, CARDS.length - relativeIndex);
              const isActive = distanceFromFront === 0;
              const isNeighbor = distanceFromFront === 1;
              const relativeAngle = (cardIndex - rotationStep) * cardAngle + dragAngle;
              const frontBackDepth = Math.cos((relativeAngle * Math.PI) / 180);
              const orbitY = frontBackDepth >= 0
                ? frontBackDepth * 60
                : frontBackDepth * 20;

              return (
                <div
                  key={cardIndex}
                  className="swipe-card"
                  data-state={isActive ? "front" : isNeighbor ? "neighbor" : "hidden"}
                  aria-hidden={!isActive}
                  role={isActive ? "group" : undefined}
                  aria-label={isActive ? `${card.title}. Use the arrow keys or swipe to rotate cards.` : undefined}
                  tabIndex={isActive ? 0 : undefined}
                  onKeyDown={isActive ? handleKeyDown : undefined}
                  style={{
                    "--angle": `${cardIndex * cardAngle}deg`,
                    "--radius": `${radius}px`,
                    "--orbit-y": `${orbitY}px`,
                  }}
                >
                  <div className="swipe-face swipe-front">
                    <strong>{card.title}</strong>
                    <span>{card.text}</span>
                  </div>
                  <div className="swipe-face swipe-back" aria-hidden="true" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
