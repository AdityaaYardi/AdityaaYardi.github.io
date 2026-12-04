import type { Diagram as DiagramData } from "@/data/projects";

/**
 * Diagram: columns of nodes joined by hairlines, drawn from data.
 * Labels are live text. On a narrow container the flow turns vertical.
 * The accent pulse along the lines only runs while the surrounding card is
 * hovered or focused (see globals.css), so nothing loops unattended.
 */

const centre = (index: number, count: number) => ((index + 0.5) / count) * 100;

function pairs(from: number, to: number): [number, number][] {
  if (from === to) return Array.from({ length: from }, (_, i) => [i, i]);
  const out: [number, number][] = [];
  for (let i = 0; i < from; i++) for (let j = 0; j < to; j++) out.push([i, j]);
  return out;
}

function Wire({ from, to }: { from: number; to: number }) {
  const links = pairs(from, to);
  return (
    <>
      <svg className="dg__wire dg__wire--h" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {links.map(([i, j]) => {
          const a = centre(i, from);
          const b = centre(j, to);
          const d = `M0,${a} C50,${a} 50,${b} 100,${b}`;
          return (
            <g key={`${i}-${j}`}>
              <path d={d} />
              <path d={d} className="dg__pulse" pathLength={100} />
            </g>
          );
        })}
      </svg>
      <svg className="dg__wire dg__wire--v" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {links.map(([i, j]) => {
          const a = centre(i, from);
          const b = centre(j, to);
          const d = `M${a},0 C${a},50 ${b},50 ${b},100`;
          return (
            <g key={`${i}-${j}`}>
              <path d={d} />
              <path d={d} className="dg__pulse" pathLength={100} />
            </g>
          );
        })}
      </svg>
    </>
  );
}

export function Diagram({ data }: { data: DiagramData }) {
  return (
    <div className="dg" role="img" aria-label={data.label}>
      <div className="dg__flow" aria-hidden="true">
        {data.columns.map((column, index) => (
          <div key={index} className="contents">
            {index > 0 ? <Wire from={data.columns[index - 1].length} to={column.length} /> : null}
            <div className="dg__col">
              {column.map((node) => (
                <div key={node.label} className={`dg__node ${node.main ? "dg__node--main" : ""}`}>
                  {node.label}
                  {node.sub ? <small>{node.sub}</small> : null}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
