const SIZES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-4',
  lg: 'h-12 w-12 border-4',
};

export default function LoadingSpinner({ size = 'md', label = 'Loading...', inherit = false }) {
  const colorClass = inherit ? '' : 'text-indigo-600';

  return (
    <span role="status" className={`inline-flex items-center ${colorClass}`}>
      <span
        className={`${SIZES[size] || SIZES.md} animate-spin rounded-full border-current border-t-transparent`}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}