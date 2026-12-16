const SPARKS = [
  { left: 8, top: 18, size: 2.2, delay: 0.2 },
  { left: 16, top: 62, size: 1.4, delay: 1.4 },
  { left: 24, top: 34, size: 2.6, delay: 0.8 },
  { left: 33, top: 12, size: 1.5, delay: 2.1 },
  { left: 42, top: 48, size: 2.1, delay: 0.5 },
  { left: 51, top: 23, size: 1.3, delay: 1.7 },
  { left: 59, top: 71, size: 2.4, delay: 0.9 },
  { left: 67, top: 15, size: 1.8, delay: 2.5 },
  { left: 74, top: 55, size: 2.2, delay: 0.3 },
  { left: 82, top: 31, size: 1.5, delay: 1.2 },
  { left: 89, top: 68, size: 2.5, delay: 1.9 },
  { left: 94, top: 20, size: 1.6, delay: 0.7 },
];

export function AppBackground() {
  return (
    <div className="app-bg" aria-hidden="true">
      <div className="app-bg__glow app-bg__glow--one" />
      <div className="app-bg__glow app-bg__glow--two" />
      <div className="app-bg__glow app-bg__glow--three" />
      <div className="app-bg__stadium">
        <span className="app-bg__flood app-bg__flood--left" />
        <span className="app-bg__flood app-bg__flood--right" />
        <span className="app-bg__track" />
        <span className="app-bg__track app-bg__track--two" />
      </div>
      <div className="app-bg__sparks">
        {SPARKS.map((item, index) => (
          <span
            key={index}
            style={{
              left: `${item.left}%`,
              top: `${item.top}%`,
              width: item.size,
              height: item.size,
              animationDelay: `${item.delay}s`,
            }}
          />
        ))}
      </div>
      <div className="app-bg__grain" />
    </div>
  );
}
