import { useAuth } from "../auth/AuthContext.js";

function Header() {
  const { user, logout } = useAuth();
  return (
    <header className="app-header">
      <h1>Room booking</h1>
      <div className="user-info">
        <span>
          Signed in as <strong>{user.displayName}</strong> ({user.role})
        </span>
        <button type="button" className="button-secondary" onClick={logout}>Sign out</button>
      </div>
    </header>
  );
}

export default Header;
