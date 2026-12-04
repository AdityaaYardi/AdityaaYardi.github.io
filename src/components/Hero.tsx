import { Fragment, type CSSProperties } from "react";
import { mailto, site } from "@/data/site";
import { TypedRole } from "./TypedRole";

const greeting = `Hi, I’m ${site.name}`;
const roles = ["mechanical engineer", "robotics engineer", "ROS 2 developer"] as const;

/**
 * Full-screen photo with the words over its darkened lower part. It enters once
 * on load (word masks, then the lines below, the picture settling); after that
 * only the typed role moves.
 */
export function Hero() {
  const links = [
    { label: "See projects", href: "#projects" },
    { label: "Email me", href: mailto },
    ...(site.cv ? [{ label: "View CV", href: site.cv }] : []),
    { label: "LinkedIn", href: site.linkedin, external: true },
    ...(site.github ? [{ label: "GitHub", href: site.github, external: true }] : []),
  ];

  return (
    <section className="hero" aria-labelledby="hero-h">
      <img
        src="/images/hero-aditya.jpg"
        alt="Aditya Yardi standing with arms outstretched in front of a Formula 1 car in a glass-domed hangar"
        width={1500}
        height={1125}
        className="hero__photo enter-settle"
        fetchPriority="high"
      />

      <div className="wrap hero__text">
        <h1 id="hero-h" className="t-h1" aria-label={greeting}>
          {greeting.split(" ").map((word, index) => (
            <Fragment key={index}>
              <span className="enter-mask" aria-hidden="true">
                <span className="enter-word" style={{ "--i": index } as CSSProperties}>
                  {word}
                </span>
              </span>{" "}
            </Fragment>
          ))}
        </h1>

        <p className="enter-fade t-h3 mt-2" style={{ "--i": 0 } as CSSProperties}>
          I am a <TypedRole roles={roles} />
        </p>

        <p className="enter-fade t-lead mt-3 max-w-[56ch]" style={{ "--i": 1 } as CSSProperties}>
          I build ROS 2 motion planning and control for a UR10e, after two years of mechanical design
          and commissioning in industry.
        </p>

        <p className="enter-fade t-small mt-2 font-medium" style={{ "--i": 2 } as CSSProperties}>
          {site.location} · {site.availability}
        </p>

        <ul className="enter-fade hero__links" style={{ "--i": 3 } as CSSProperties}>
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="btn btn--photo"
                {...("external" in link ? { target: "_blank", rel: "noreferrer" } : {})}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
