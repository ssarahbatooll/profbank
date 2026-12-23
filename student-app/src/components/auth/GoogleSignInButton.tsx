'use client'

export function GoogleSignInButton({ label = 'Continue with Google' }: { label?: string }) {
  return (
    <a className="pb-button-ghost pb-button-block pb-google-btn" href="/api/auth/google">
      <GoogleMark aria-hidden="true" />
      {label}
    </a>
  )
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.083 36 24 36c-5.514 0-10.08-3.87-11.177-9.045H3.809v6.694C6.386 39.403 14.741 44 24 44c9.941 0 18-8.059 18-18 0-.69-.04-1.37-.111-2.083z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 16.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C33.64 6.053 29.082 4 24 4 14.741 4 6.386 8.597 3.809 17.309l2.497 4.382z" />
      <path fill="#4CAF50" d="M24 44c5.132 0 9.86-1.947 13.409-5.136l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C6.455 39.556 14.741 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a17.89 17.89 0 0 1-1.204 7.455l.063-.046 6.19 5.238C41.99 36.455 44 30.555 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  )
}