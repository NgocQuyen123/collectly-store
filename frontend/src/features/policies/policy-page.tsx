import Link from "next/link";
import { POLICIES, type Policy } from "./policies";

/** Một trang chính sách kèm liên kết sang các chính sách khác. */
export function PolicyPage({ policy }: { policy: Policy }) {
  return (
    <main className="page-shell section stack">
      <h1>{policy.title}</h1>
      <nav className="row" aria-label="Chính sách">
        {POLICIES.map((item) => (
          <Link
            key={item.slug}
            className={`button button-small ${item.slug === policy.slug ? "button-primary" : "button-outline"}`}
            href={`/chinh-sach/${item.slug}`}
          >
            {item.title}
          </Link>
        ))}
      </nav>
      {policy.sections.map((section) => (
        <section key={section.heading} className="card card-padded">
          <h2 className="card-title">{section.heading}</h2>
          <ul>
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
