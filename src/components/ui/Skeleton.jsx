import { cn } from '../../lib/cn.js'

/**
 * Kerangka pemuatan (skeleton) dengan efek kilau.
 *
 * Bentuk siap pakai: Skeleton.Text, Skeleton.Circle, Skeleton.Block.
 */
function SkeletonBase({ className = '', rounded = 'rounded-panel', ...rest }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-shimmer bg-[length:200%_100%]',
        'bg-gradient-to-r from-surface via-surface-soft to-surface',
        rounded,
        className
      )}
      {...rest}
    />
  )
}

function Text({ lines = 3, className = '' }) {
  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <SkeletonBase
          key={index}
          rounded="rounded-md"
          className={cn('h-3.5', index === lines - 1 ? 'w-2/3' : 'w-full')}
        />
      ))}
    </div>
  )
}

function Circle({ size = 'h-10 w-10', className = '' }) {
  return <SkeletonBase rounded="rounded-full" className={cn(size, className)} />
}

function Block({ className = 'h-32 w-full' }) {
  return <SkeletonBase className={className} />
}

const Skeleton = Object.assign(SkeletonBase, { Text, Circle, Block })

export default Skeleton
export { Text as SkeletonText, Circle as SkeletonCircle, Block as SkeletonBlock }
