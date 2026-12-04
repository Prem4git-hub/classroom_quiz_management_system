import LoadingSpinner from '../common/LoadingSpinner.jsx';

const VARIANTS = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:outline-indigo-600',
  secondary:
    'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus-visible:outline-slate-400',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600',
};

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  isLoading = false,
  fullWidth = false,
  disabled = false,
  ...rest
}) {
  const variantClass = VARIANTS[variant] || VARIANTS.primary;
  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variantClass} ${widthClass}`}
    >
      {isLoading && <LoadingSpinner size="sm" inherit label="Please wait..." />}
      {children}
    </button>
  );
}