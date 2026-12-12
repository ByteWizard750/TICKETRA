import { createBrowserRouter } from 'react-router';
import { NotFound } from '../components/NotFound';
import { AdminEventsPage } from '../features/admin/AdminEventsPage';
import { AdminLayout } from '../features/admin/AdminLayout';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { RequireAdmin } from '../features/auth/RequireAdmin';
import { RequireAuth } from '../features/auth/RequireAuth';
import { MyBookingsPage } from '../features/bookings/MyBookingsPage';
import { BrowsePage } from '../features/events/BrowsePage';
import { EventDetailPage } from '../features/events/EventDetailPage';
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
            element: <BrowsePage />,
          },
          {
            path: '/events/:id',
            element: <EventDetailPage />,
          },
          {
            path: '/bookings',
            element: <MyBookingsPage />,
          },
          {
            element: <RequireAdmin />,
            children: [
              {
                element: <AdminLayout />,
                children: [
                  {
                    path: '/admin',
                    element: <AdminEventsPage />,
                  },
                  {
                    path: '/admin/events/new',
                    element: (
                      <PlaceholderPage
                        title="New Event"
                        subtitle="Event creation form will be implemented in M7.1."
                      />
                    ),
                  },
                  {
                    path: '/admin/events/:id/edit',
                    element: (
                      <PlaceholderPage
                        title="Edit Event"
                        subtitle="Event editing form will be implemented in M7.1."
                      />
                    ),
                  },
                  {
                    path: '/admin/audit',
                    element: (
                      <PlaceholderPage
                        title="Audit Log"
                        subtitle="Audit log viewer will be implemented in M7.3."
                      />
                    ),
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
