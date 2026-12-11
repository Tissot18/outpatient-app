import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Enable hover lift + shadow transition */
  hover?: boolean;
  /** Use the denser "tile" style for stat blocks */
  tile?: boolean;
  /** Remove default padding (for tables/lists that manage their own) */
  padded?: boolean;
  children: React.ReactNode;
}

const Card: React.FC<CardProps> = ({
  hover = false,
  tile = false,
  padded = true,
  className = '',
  children,
  ...rest
}) => {
  const base = tile ? 'ui-tile' : 'ui-card';
  const hoverCls = hover && !tile ? 'ui-card-hover' : '';
  const pad = padded ? 'p-5 sm:p-6' : '';

  return (
    <div className={`${base} ${hoverCls} ${pad} ${className}`} {...rest}>
      {children}
    </div>
  );
};

export default Card;