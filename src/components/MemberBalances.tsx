import type { MemberBalance } from '../types/expense';
import { formatPaise } from '../utils/money';
import styles from './MemberBalances.module.css';

interface MemberBalancesProps {
  balances: readonly MemberBalance[];
}

function getBalanceText(balancePaise: number): string {
  if (balancePaise > 0) {
    return `Gets back ${formatPaise(balancePaise)}`;
  }
  if (balancePaise < 0) {
    return `Owes ${formatPaise(Math.abs(balancePaise))}`;
  }
  return 'Settled up';
}

function getBalanceToneClass(balancePaise: number): string {
  if (balancePaise > 0) {
    return styles.positive;
  }
  if (balancePaise < 0) {
    return styles.negative;
  }
  return styles.settled;
}

export function MemberBalances({ balances }: MemberBalancesProps) {
  return (
    <section aria-labelledby="balances-heading" className={styles.section}>
      <h2 id="balances-heading" className={styles.heading}>
        Member Balances
      </h2>
      <div className={styles.grid}>
        {balances.map((item) => (
          <article key={item.memberId} className={styles.card}>
            <div className={styles.name}>{item.name}</div>
            <div className={`${styles.status} ${getBalanceToneClass(item.balance)}`}>
              {getBalanceText(item.balance)}
            </div>
            <div className={styles.breakdown}>
              <span>Paid {formatPaise(item.totalPaid)}</span>
              <span>Share {formatPaise(item.totalShare)}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
