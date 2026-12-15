import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }

export default function Button({ variant = 'primary', className = '', type = 'button', ...rest }: Props) {
  const base = variant === 'primary' ? 'nova-btn-primary' : 'nova-btn-secondary'
  return <button type={type} className={`${base} ${className}`} {...rest} />
}
