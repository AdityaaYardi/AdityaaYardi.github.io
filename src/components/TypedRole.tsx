"use client";

import { useEffect, useState } from "react";

/**
 * Types each role out, holds it, deletes it and moves on to the next. Screen
 * readers get the whole list once; under reduced motion the first role stands.
 */
export function TypedRole({ roles }: { roles: readonly string[] }) {
  const [text, setText] = useState(roles[0]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let role = 0;
    let length = roles[0].length;
    let deleting = true;
    let timer = 0;

    const step = () => {
      length += deleting ? -1 : 1;
      setText(roles[role].slice(0, length));
      let wait = deleting ? 40 : 80;
      if (deleting && length === 0) {
        deleting = false;
        role = (role + 1) % roles.length;
        wait = 300;
      } else if (!deleting && length === roles[role].length) {
        deleting = true;
        wait = 2200;
      }
      timer = window.setTimeout(step, wait);
    };

    timer = window.setTimeout(step, 2600);
    return () => window.clearTimeout(timer);
  }, [roles]);

  return (
    <>
      <span className="sr-only">{roles.join(", ")}</span>
      <span className="hero__role" aria-hidden="true">
        {text}
      </span>
    </>
  );
}
