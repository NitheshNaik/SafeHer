import { CircleAlert } from "lucide-react";
import { useEffect, useId } from "react";

/** Page shell: sets the tab title and renders the heading. */
export function Page({ title, intro, children, narrow }) {
  useTitle(title);
  return (
    <div className={narrow ? "wrap page narrow" : "wrap page"}>
      <header className="page-head">
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </header>
      {children}
    </div>
  );
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | SafeHer` : "SafeHer: safety, health and rights for women in India";
  }, [title]);
}

export function Field({ label, hint, as: Tag = "input", ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}

export function Problem({ children }) {
  return (
    <div role="alert">
      {children && <p className="problem"><CircleAlert /> {children}</p>}
    </div>
  );
}
