import AuthProvider from "./auth/AuthProvider.jsx";
import { useAuth } from "./auth/AuthContext.js";
import Header from "./components/Header.jsx";
import LoginForm from "./components/LoginForm.jsx";

function AppContent() {
  const { user } = useAuth();
  if (!user) {
    return (
      <main>
        <LoginForm />
      </main>
    );
  }

  return (
    <>
      <Header />
      <main>
        <p>Rooms and bookings will be shown here.</p>
      </main>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
