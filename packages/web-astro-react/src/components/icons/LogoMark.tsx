import type { ComponentProps } from 'react';

// a placeholder for the site's mark: a rounded square with a circle cut out of it, so the circle
// shows whatever is behind it. It takes the text color. public/icon.svg is the same drawing in the
// brand's color
export function LogoMark(props: ComponentProps<'svg'>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path
        fillRule="evenodd"
        d="M5.25 0h13.5A5.25 5.25 0 0 1 24 5.25v13.5A5.25 5.25 0 0 1 18.75 24H5.25A5.25 5.25 0 0 1 0 18.75V5.25A5.25 5.25 0 0 1 5.25 0ZM12 6.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 0 0 0-11Z"
      />
    </svg>
  );
}
