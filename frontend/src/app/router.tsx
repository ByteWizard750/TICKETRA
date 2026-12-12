import { createBrowserRouter } from 'react-router';
import { NotFound } from '../components/NotFound';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { RequireAdmin } from '../features/auth/RequireAdmin';
import { RequireAuth } from '../features/auth/RequireAuth';
import { AuthShell, PlaceholderPage, RouteErrorFallback } from './RouteShells';

export const router = createBrowserRouter([
  {
    element: <AuthShell />,
    errorElement: <RouteErrorFallback />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            path: '/',
            element: (
              <PlaceholderPage
                title="Upcoming Programme"
                subtitle="Event listings and discovery will appear here."
              />
            ),
          },
          {
            path: '/events/:id',
            element: (
              <PlaceholderPage
                title="Event Detail"
                subtitle="Seat availability and ticket reservation will appear here."
              />
            ),
          },
          {
            path: '/bookings',
            element: (
              <PlaceholderPage
                title="My Bookings"
                subtitle="Your reserved tickets and cancellation ledger will appear here."
              />
            ),
          },
          {
            element: <RequireAdmin />,
            children: [
              {
                path: '/admin',
                element: (
                  <PlaceholderPage
                    title="Admin Ledger"
                    subtitle="Programme event management and audit log will appear here."
                  />
                ),
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
