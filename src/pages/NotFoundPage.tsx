import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  return (
    <section className={styles.card}>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.message}>
        The page you requested does not exist.
      </p>
      <Link to="/" className={styles.link}>
        Back to Expenses
      </Link>
    </section>
  );
}
