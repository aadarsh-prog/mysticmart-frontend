export default function Spinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'w-4 h-4 border-2', md: 'w-8 h-8 border-2', lg: 'w-12 h-12 border-4' }
  return <div className={`${sizes[size]} border-blue-500/30 border-t-blue-500 rounded-full animate-spin ${className}`} />
}