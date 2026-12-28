import { useRef } from "react";
import ErrorMessage from "./ErrorMessage.jsx";

// A titled section with the loading, error and empty states shared by both lists
function ListSection({ id, title, toolbar, loading, error, onRetry, items, emptyText, children }) {
  const headingRef = useRef(null);

  function handleRetry() {
    headingRef.current.focus(); // the button disappears, so keep the keyboard position in this section
    onRetry();
  }

  return (
    <section aria-labelledby={id} aria-busy={loading}>
      <h2 id={id} ref={headingRef} tabIndex={-1}>{title}</h2>
      {toolbar}
      {loading && !items && <p>Loading…</p>}
      {error && (
        <div className="load-error">
          <ErrorMessage message={error.message} />
          <button type="button" onClick={handleRetry}>Try again</button>
        </div>
      )}
      {items?.length === 0 && <p>{emptyText}</p>}
      {items?.length > 0 && children}
    </section>
  );
}

export default ListSection;
