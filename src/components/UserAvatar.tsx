import React, { useEffect, useState } from 'react';

interface UserAvatarProps {
  name?: string;
  email?: string;
  photoURL?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  email,
  photoURL,
  size = 'md',
  tone = 'dark',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoURL]);

  const sizeClasses =
    size === 'xs'
      ? 'w-6 h-6 text-[11px]'
      : size === 'sm'
      ? 'w-7 h-7 text-xs'
      : size === 'lg'
      ? 'w-11 h-11 text-lg'
      : 'w-9 h-9 text-sm';

  const initial = (name?.trim() || email?.trim() || 'P').slice(0, 1).toUpperCase();

  if (photoURL && !imgFailed) {
    return (
      <img
        src={photoURL}
        alt={name ? `${name} profile` : 'User profile'}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClasses} rounded-full object-cover ${
          tone === 'light' ? 'border border-white/30' : 'border border-[#D5D9D9]'
        } bg-[#F3F4F6] shrink-0`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClasses} rounded-full ${
        tone === 'light'
          ? 'bg-[#FF9900] text-[#131921]'
          : 'bg-[#131921] text-[#FF9900]'
      } flex items-center justify-center font-display font-bold shrink-0`}
    >
      {initial}
    </span>
  );
};
