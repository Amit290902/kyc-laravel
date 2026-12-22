import type { User } from '@/lib/types';
import { initials } from '@/lib/format';

export default function Avatar({ user, large = false }: { user: User; large?: boolean }) {
  const size = large ? 72 : 38;

  return (
    <span
      className={`avatar ${large ? 'avatar-large' : ''}`}
      style={{
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        maxWidth: size,
        maxHeight: size,
        borderRadius: '50%',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
        background: '#ecfdf5',
        color: '#059669',
        fontWeight: 700,
        fontSize: large ? 24 : 12,
        border: '1px solid var(--border-color)',
        verticalAlign: 'middle',
      }}
    >
      {user.profile_image ? (
        <img
          src={`${user.profile_image}?v=${encodeURIComponent(user.updated_at)}`}
          alt={user.name}
          className="avatar-img"
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : (
        initials(user.name)
      )}
    </span>
  );
}
