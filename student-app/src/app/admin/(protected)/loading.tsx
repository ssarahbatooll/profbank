export default function LoadingAdmin() {
  return <section className="pb-flow" role="status" aria-label="Loading administration records">
    <div className="pb-skeleton pb-skeleton--title" />
    <div className="pb-panel pb-flow">
      {Array.from({ length: 5 }, (_, i) => <div key={i} className="pb-skeleton pb-skeleton--row" />)}
    </div>
  </section>
}
