export const initials = (name?: string | null): string => {
  if (!name || typeof name !== 'string') return 'CL';
  const clean = name.trim();
  if (!clean) return 'CL';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  return parts.slice(0, 2).map(part => part[0] || '').join('').toUpperCase() || 'CL';
};
export const formatDate = (value?: string | null): string => {
  if (!value) return '—';
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    }).format(d);
  } catch {
    return String(value);
  }
};
export const formatDob = (value: string | null | undefined): string => {
  if (!value) return 'Not specified';
  try {
    const raw = String(value).split('T')[0].trim();
    const parts = raw.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (parts.length === 3 && parts[0].length === 4) {
      const [year, month, day] = parts;
      const mIdx = parseInt(month, 10) - 1;
      const mName = monthNames[mIdx] || month;
      return `${day.padStart(2, '0')} ${mName} ${year}`;
    }
    const d = new Date(value);
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, '0');
      const mName = monthNames[d.getMonth()] || String(d.getMonth() + 1);
      const year = d.getFullYear();
      return `${day} ${mName} ${year}`;
    }
    return raw;
  } catch {
    return String(value).split('T')[0] || 'Not specified';
  }
};
export const formatStatus = (status: string | null | undefined): string => {
  if (!status) return '—';
  return status.charAt(0).toUpperCase() + status.slice(1);
};

export const timeAgo = (dateStr?: string | null): string => {
  if (!dateStr) return 'Recently';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'Recently';
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return formatDate(dateStr);
  } catch {
    return 'Recently';
  }
};

export const formatDateTime = (value: string | null | undefined): string => {
  if (!value) return '—';
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    }).format(d);
  } catch {
    return String(value);
  }
};

