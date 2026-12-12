import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { Field } from '../../components/Field';
import { PageHeading } from '../../components/PageHeading';
import { register } from '../../lib/api/auth';
import { ApiError } from '../../lib/api/errors';
import { errorCopy } from '../../lib/errorCopy';
import {
  validateEmail,
  validateName,
  validateRegisterPassword,
} from '../../lib/validation';
import { AuthSpecimen } from './AuthSpecimen';
import { PasswordToggle } from './PasswordToggle';
import { useAuth } from './useAuth';

export function RegisterPage() {
  const { status, signInSuccess } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<{
    name: boolean;
    email: boolean;
    password: boolean;
  }>({
    name: false,
    email: false,
    password: false,
  });
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      register({
        name: name.trim(),
        email: email.trim(),
        password,
      }),
    onSuccess: (res) => {
      signInSuccess(res);
      navigate('/', { replace: true });
    },
  });

  if (status === 'signedIn') {
    return <Navigate to="/" replace />;
  }

  const isEmailConflict =
    mutation.error instanceof ApiError && mutation.error.code === 'EMAIL_ALREADY_EXISTS';

  const nameError = touched.name || submitAttempted ? validateName(name) : null;
  const emailValidationError =
    touched.email || submitAttempted ? validateEmail(email) : null;
  const emailError =
    emailValidationError ??
    (isEmailConflict ? 'This email is already registered.' : null);
  const passwordError =
    touched.password || submitAttempted ? validateRegisterPassword(password) : null;

  const serverCopy =
    mutation.error && !isEmailConflict ? errorCopy(mutation.error) : null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitAttempted(true);

    const nErr = validateName(name);
    const eErr = validateEmail(email);
    const pErr = validateRegisterPassword(password);
    if (nErr || eErr || pErr) {
      return;
    }
    mutation.mutate();
  }

  return (
    <section className="mx-auto max-w-[1040px] py-10 md:py-16">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-16">
        <div>
          <PageHeading
            kicker="The Programme · Membership"
            title="Create account"
            standfirst="Reserve seats and keep your programme tickets in one ledger."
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
              id="register-name"
              label="Name"
              type="text"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, name: true }))}
              error={nameError}
            />

            <div>
              <Field
                id="register-email"
                label="Email"
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (isEmailConflict) mutation.reset();
                }}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                error={emailError}
              />
              {isEmailConflict && (
                <p className="mt-1 text-[13px] text-ink-soft">
                  <Link
                    to="/login"
                    className="font-medium text-ink underline decoration-ink/40 underline-offset-4 hover:text-vermilion-deep"
                  >
                    Sign in instead?
                  </Link>
                </p>
              )}
            </div>

            <Field
              id="register-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="new-password"
              hint="8 to 128 characters"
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
              {mutation.isPending ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 border-t border-ink/25 pt-5 text-[14px] text-ink-soft">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-ink underline decoration-ink/40 underline-offset-4 hover:text-vermilion-deep hover:decoration-vermilion-deep"
            >
              Sign in
            </Link>
          </p>
        </div>

        <AuthSpecimen />
      </div>
    </section>
  );
}
