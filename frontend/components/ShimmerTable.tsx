'use client';

export default function ShimmerTable({ rowCount = 5 }: { rowCount?: number }) {
  return (
    <>
      {/* Grid.js Top Loading Bar */}
      <tr>
        <td colSpan={6} className="gridjs-loading-bar-cell">
          <div className="gridjs-loading-bar" />
        </td>
      </tr>

      {/* Shimmer Skeleton Rows */}
      {Array.from({ length: rowCount }).map((_, idx) => (
        <tr key={idx} className="shimmer-table-row">
          {/* User profile column */}
          <td>
            <div className="shimmer-user-cell">
              <div className="shimmer-block shimmer-circle" />
              <div className="shimmer-text-group">
                <div className="shimmer-block shimmer-text-line w-28" />
                <div className="shimmer-block shimmer-text-sub w-36" />
              </div>
            </div>
          </td>

          {/* Email column */}
          <td>
            <div className="shimmer-block shimmer-text-line w-40" />
          </td>

          {/* Phone column */}
          <td>
            <div className="shimmer-block shimmer-text-line w-24" />
          </td>

          {/* Status badge column */}
          <td>
            <div className="shimmer-block shimmer-badge" />
          </td>

          {/* Created Date column */}
          <td>
            <div className="shimmer-block shimmer-text-line w-20" />
          </td>

          {/* Actions column */}
          <td className="text-right">
            <div className="shimmer-actions-row">
              <div className="shimmer-block shimmer-btn" />
              <div className="shimmer-block shimmer-btn" />
              <div className="shimmer-block shimmer-btn" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
}
