function ErrorMessage({ message }) {
  if (!message) return null;
  return <p role="alert" className="error">{message}</p>; // role="alert" is announced by screen readers
}

export default ErrorMessage;
