import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { Field } from '../../components/Field';
import { PageHeading } from '../../components/PageHeading';
import { login } from '../../lib/api/auth';
import { errorCopy } from '../../lib/errorCopy';
import { validateEmail, validateLoginPassword } from '../../lib/validation';
import { AuthSpecimen } from './AuthSpecimen';
import { PasswordToggle } from './PasswordToggle';
import { useAuth } from './useAuth';

function resolveReturnTo(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/';
  }
  return raw;
}

export function LoginPage() {
  const { status, signInSuccess } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = resolveReturnTo(searchParams.get('returnTo'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<{ email: boolean; password: boolean }>({
    email: false,
    password: false,
  });
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const mutation = useMutation({
    mutationFn: () => login({ email: email.trim(), password }),
    onSuccess: (res) => {
      signInSuccess(res);
      navigate(returnTo, { replace: true });
    },
  });

  if (status === 'signedIn') {
    return <Navigate to={returnTo} replace />;
  }

  const emailError = touched.email || submitAttempted ? validateEmail(email) : null;
  const passwordError =
    touched.password || submitAttempted ? validateLoginPassword(password) : null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitAttempted(true);

    const eErr = validateEmail(email);
    const pErr = validateLoginPassword(password);
    if (eErr || pErr) {
      return;
    }
    mutation.mutate();
  }

  const serverCopy = mutation.error ? errorCopy(mutation.error) : null;

  return (
    <section className="mx-auto max-w-[1040px] py-10 md:py-16">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-16">
        <div>
          <PageHeading
            kicker="The Programme · Box Office"
            title="Sign in"
            standfirst="Sign in to see what's on."
            size="xl"
          />

          <div className="my-6 border-t border-ink/25" />

          <form noValidate onSubmit={handleSubmit} className="space-y-5">
            {serverCopy && (
              <ErrorPanel
                heading={serverCopy.heading}
                message={serverCopy.message}
                requestId={serverCopy.requestId}
              />
            )}

            <Field
              id="login-email"
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, email: true }))}
              error={emailError}
            />

            <Field
              id="login-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
              error={passwordError}
              trailing={
                <PasswordToggle
                  visible={showPassword}
                  onToggle={() => setShowPassword((prev) => !prev)}
                />
              }
            />

            <Button
              type="submit"
              variant="primary"
              disabled={mutation.isPending}
              className="w-full"
            >
              {mutation.isPending ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-6 border-t border-ink/25 pt-5 text-[14px] text-ink-soft">
            New to The Programme?{' '}
            <Link
              to="/register"
              className="font-medium text-ink underline decoration-ink/40 underline-offset-4 hover:text-vermilion-deep hover:decoration-vermilion-deep"
            >
              Create an account
            </Link>
          </p>
        </div>

        <AuthSpecimen />
      </div>
    </section>
  );
}
