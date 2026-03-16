// src/app/(auth)/register/page.tsx
import { AuthForm } from '@/components/auth/AuthForm'
import { signUp } from '@/lib/auth/actions'

export default function RegisterPage() {
  return <AuthForm mode="register" action={signUp} />
}
