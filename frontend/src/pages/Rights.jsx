import { ChevronDown, Phone, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { HELPLINES } from "../../../shared/helplines.js";
import { Page } from "../components/ui.jsx";
import { CATEGORIES, searchLaws } from "../lib/laws.js";

const SITES = [
  ["National Commission for Women", "https://www.ncw.gov.in/"],
  ["National Legal Services Authority", "https://nalsa.gov.in/"],
  ["Cyber Crime Reporting Portal", "https://cybercrime.gov.in/"],
  ["India Code: full text of every Act", "https://www.indiacode.nic.in/"],
];

export default function Rights() {
  const { hash } = useLocation();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(null);
  const results = searchLaws(query, category);

  useEffect(() => {
    if (hash === "#helplines") document.getElementById("helplines")?.scrollIntoView();
  }, [hash]);

  return (
    <Page title="Your rights" intro="What the law says, and what you can do about it. Written for women in India.">
      <div className="search">
        <Search aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try dowry, stalking or maternity"
          aria-label="Search laws"
        />
      </div>
      <div className="chips" role="group" aria-label="Filter by topic">
        {[null, ...CATEGORIES].map((name) => (
          <button key={name ?? "all"} aria-pressed={category === name} onClick={() => setCategory(name)}>
            {name ?? "All"}
          </button>
        ))}
      </div>

      <p className="sr-only" role="status">{results.length} {results.length === 1 ? "law" : "laws"} found</p>
      <div className="laws">
        {results.map((item) => (
          <details key={item.title} className="law">
            <summary>
              <span><small>{item.category}</small><b>{item.title}</b></span>
              <ChevronDown aria-hidden="true" />
            </summary>
            <div className="law-body">
              <p>{item.summary}</p>
              <h3>What you can do</h3>
              <ul>{item.actions.map((action) => <li key={action}>{action}</li>)}</ul>
              <p className="law-source">{item.law}</p>
            </div>
          </details>
        ))}
        {results.length === 0 && (
          <p className="empty">
            Nothing matches that. Try another word, or call <a href="tel:15100">15100</a> for free legal aid.
          </p>
        )}
      </div>

      <section id="helplines" className="home-section">
        <h2>Helplines</h2>
        <div className="helplines">
          {HELPLINES.map(({ number, name, detail }) => (
            <a key={number} href={`tel:${number}`} className="helpline">
              <strong>{number}</strong>
              <span><b>{name}</b>{detail}</span>
              <Phone aria-hidden="true" />
            </a>
          ))}
        </div>
        <ul className="sites">
          {SITES.map(([name, url]) => (
            <li key={url}><a href={url} target="_blank" rel="noreferrer">{name}</a></li>
          ))}
        </ul>
      </section>

      <p className="note">
        This is general information, not legal advice. Laws change, and every case is different.
        For advice on yours, call 15100 or speak to a lawyer.
      </p>
    </Page>
  );
}
