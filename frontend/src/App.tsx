import { BrowserRouter } from 'react-router-dom';
import { CookieBanner } from './components/common/CookieBanner';
import { AuthProvider } from './context/AuthContext';
import { ContentProvider } from './context/ContentContext';
import { AppRoutes } from './routes/index.route';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ContentProvider>
          <AppRoutes />
          <CookieBanner />
        </ContentProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
