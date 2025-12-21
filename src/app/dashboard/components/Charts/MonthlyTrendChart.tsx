import React from "react";
import styles from "./MonthlyTrendChart.module.css";
import "../../pages/expenses/expensespage.css"

interface MonthlyTrendChartProps {
  data: { month: string; total: number }[];
}

export default function MonthlyTrendChart({ data }: MonthlyTrendChartProps) {
  const chartData = data.slice(-8).reverse();
  const max = Math.max(...chartData.map(d => d.total), 1);

  // Calcola larghezza massima disponibile per le barre (responsive)
  const maxBarWidth = typeof window !== 'undefined' && window.innerWidth <= 480 ? 180 : 320;

  return (
    <div>
      <div className={styles.list}>
        {chartData.map(({ month, total }) => {
          // Calcola larghezza in pixel basata sul massimo
          const barWidth = Math.max(20, (total / max) * maxBarWidth);
          return (
            <div key={month} className={styles.row}>
              <span className={styles.month}>{month.slice(5)}</span>

              <div
                className={styles.bar}
                style={{ width: `${barWidth}px` }}
              />

              <span className={styles.value}>€{total.toFixed(2)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}