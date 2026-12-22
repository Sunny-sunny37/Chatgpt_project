import { useState } from 'react';
import { Bot, Mail, User, UserPlus, Loader2, Users } from "lucide-react";
import styles from '../SignIn/SignIn.module.css';

export default function Register({
  onRegister,
  onSwitchToSignIn,
  isSubmitting = false,
  error = '',
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [localError, setLocalError] = useState('');

  const handleSubmit = async e => {
    e.preventDefault();
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedFirst || !trimmedLast || !trimmedEmail) {
      setLocalError('Please enter your first name, last name, and email.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }

    setLocalError('');
    await onRegister({
      firstName: trimmedFirst,
      lastName: trimmedLast,
      email: trimmedEmail,
    });
  };

  const displayError = localError || error;

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <section className={styles.card}>
          <div className={styles.brand}>
            <div className={styles.brandIcon}>
              <Bot size={22} />
            </div>
            <span className={styles.brandName}>ChatGPT Clone</span>
          </div>

          <div className={styles.modeTabs}>
            <button
              type='button'
              className={styles.modeTab}
              onClick={onSwitchToSignIn}
              disabled={isSubmitting}
            >
              Sign in
            </button>
            <button
              type='button'
              className={`${styles.modeTab} ${styles.activeTab}`}
              disabled={isSubmitting}
            >
              Register
            </button>
          </div>

          <div className={styles.headingGroup}>
            <h1 className={styles.title}>Create account</h1>
            <p className={styles.subtitle}>
              Register with your first name, last name, and email. No password
              required.
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.nameRow}>
              <label className={styles.field}>
                <span className={styles.label}>First name</span>
                <div className={styles.inputWrapper}>
                  <User size={16} className={styles.inputIcon} />
                  <input
                    type='text'
                    name='firstName'
                    className={styles.input}
                    placeholder='Jane'
                    value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                    disabled={isSubmitting}
                    autoComplete='given-name'
                    required
                  />
                </div>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Last name</span>
                <div className={styles.inputWrapper}>
                  <User size={16} className={styles.inputIcon} />
                  <input
                    type='text'
                    name='lastName'
                    className={styles.input}
                    placeholder='Smith'
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    disabled={isSubmitting}
                    autoComplete='family-name'
                    required
                  />
                </div>
              </label>
            </div>

            <label className={styles.field}>
              <span className={styles.label}>Email address</span>
              <div className={styles.inputWrapper}>
                <Mail size={16} className={styles.inputIcon} />
                <input
                  type='email'
                  name='email'
                  className={styles.input}
                  placeholder='jane.smith@example.com'
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  disabled={isSubmitting}
                  autoComplete='email'
                  required
                />
              </div>
            </label>

            {displayError && (
              <div className={styles.error} role='alert'>
                {displayError}
              </div>
            )}

            <button
              type='submit'
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className={styles.spinner} />
                  <span>Registering...</span>
                </>
              ) : (
                <>
                  <UserPlus size={18} />
                  <span>Register</span>
                </>
              )}
            </button>
          </form>

          <p className={styles.switchText}>
            Already registered?
            <button
              type='button'
              className={styles.switchLink}
              onClick={onSwitchToSignIn}
              disabled={isSubmitting}
            >
              Sign in here
            </button>
          </p>
        </section>
      </div>
    </div>
  );
}
