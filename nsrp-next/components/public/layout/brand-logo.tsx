import styles from "./brand-logo.module.css";

export function BrandLogo() {
  return (
    <span className={styles.brand}>
      <img src="/images/logo_small.png" alt="" width={55} height={50} />
      <span className={styles.wordmark}>
        <strong>신서울공작창</strong>
        <span>NEW SEOUL RAILWAY PLANT</span>
      </span>
    </span>
  );
}
