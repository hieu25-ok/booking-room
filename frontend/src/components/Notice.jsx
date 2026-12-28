import { useEffect, useRef } from "react";

// The result of the last action. It takes focus, because the form the user was in has closed.
function Notice({ notice }) {
  const ref = useRef(null);

  useEffect(() => {
    if (notice) ref.current.focus(); // also scrolls it into view on a small screen
  }, [notice]);

  if (!notice) return null;
  const isError = notice.type === "error";
  return (
    <p ref={ref} tabIndex={-1} role={isError ? "alert" : "status"} className={isError ? "error" : "success"}>
      {notice.text}
    </p>
  );
}

export default Notice;
