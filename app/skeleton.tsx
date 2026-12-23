function Bars({ count = 3 }: { count?: number }) {
  return Array.from({ length: count }, (_, i) => <i key={i} />);
}

export function DeskSkeleton() {
  return (
    <div className="desk" role="status" aria-label="Зареждане на панела">
      <div className="sk sk-desk" aria-hidden="true">
        <div className="d-nav">
          <Bars count={7} />
        </div>
        <i className="sk-title" />
        <div className="sk-list">
          <Bars count={4} />
        </div>
      </div>
    </div>
  );
}

export function Skeleton({ route }: { route: string }) {
  const cards = ["zones", "menu", "gallery", "events", "prices"].includes(
    route,
  );
  const form = ["profile", "track"].includes(route);
  return (
    <div role="status" aria-label="Зареждане" className={"sk sk-" + route}>
      {route === "birthday" ? (
        <>
          <div className="sk-steps" aria-hidden="true">
            <Bars count={6} />
          </div>
          <div className="sk-book" aria-hidden="true">
            <div>
              <i className="sk-title" />
              <i />
              <i className="sk-call" />
              <div className="sk-days">
                <Bars count={35} />
              </div>
            </div>
            <div>
              <Bars />
            </div>
          </div>
        </>
      ) : cards ? (
        <div className="sk-cards" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <div key={n}>
              <i className="sk-photo" />
              <Bars count={2} />
            </div>
          ))}
        </div>
      ) : form ? (
        <div aria-hidden="true" className="sk-form">
          <i className="sk-title" />
          <Bars />
        </div>
      ) : ["hall", "zone"].includes(route) ? (
        <div className="sk-feature" aria-hidden="true">
          <div>
            <Bars />
          </div>
          <i className="sk-photo" />
        </div>
      ) : (
        <div className="sk-list" aria-hidden="true">
          <Bars count={5} />
        </div>
      )}
    </div>
  );
}
