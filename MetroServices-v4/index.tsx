import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import { RouterProvider } from './lib/router.tsx';
import { I18nProvider } from './lib/i18n.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ServicesProvider } from './context/ServicesContext.tsx';
import { NotificationsProvider } from './context/NotificationsContext.tsx';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Could not find root element to mount to');

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <ErrorBoundary>
    <RouterProvider>
      <I18nProvider>
        <AuthProvider>
          <ServicesProvider>
            <NotificationsProvider>
              <App />
            </NotificationsProvider>
          </ServicesProvider>
        </AuthProvider>
      </I18nProvider>
    </RouterProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
