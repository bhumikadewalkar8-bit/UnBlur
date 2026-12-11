
import { useLayoutEffect, useRef, useState } from "react";

const NAV_ITEMS = [
  { label: "features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "about", href: "#about" },
];

function Navbar() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  const linksRef = useRef([]);
  const navLinksRef = useRef(null);

  useLayoutEffect(() => {
    const navLinks = navLinksRef.current;
    if (!navLinks) return undefined;

    const updateIndicator = () => {
      const activeLink = linksRef.current[activeIndex];
      if (!activeLink) return;

      const linkRect = activeLink.getBoundingClientRect();
      const navRect = navLinks.getBoundingClientRect();
      setIndicator({
        left: linkRect.left - navRect.left,
        width: linkRect.width,
      });
    };

    updateIndicator();

    const resizeObserver = new ResizeObserver(updateIndicator);
    resizeObserver.observe(navLinks);
    linksRef.current.forEach((link) => {
      if (link) resizeObserver.observe(link);
    });

    return () => resizeObserver.disconnect();
  }, [activeIndex]);

  return (
    <nav>
      <h1>UnBlur.</h1>
      <div className="nav-links" ref={navLinksRef}>
        <span
          className="nav-active-pill"
          aria-hidden="true"
          style={{ left: indicator.left, width: indicator.width }}
        />
        {NAV_ITEMS.map((item, index) => (
          <a
            key={item.href}
            href={item.href}
            ref={(element) => {
              linksRef.current[index] = element;
            }}
            aria-current={activeIndex === index ? "page" : undefined}
            onClick={() => setActiveIndex(index)}
          >
            {item.label}
          </a>
        ))}
      </div>
      <div className="nav-actions">
        <a className="nav-login" href="/login">Log in</a>
        <a className="nav-button" href="/signup">Get started</a>
      </div>
    </nav>
  );
}

export default Navbar;
