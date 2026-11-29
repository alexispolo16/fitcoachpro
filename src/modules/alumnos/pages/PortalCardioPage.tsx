import { CardioPanel } from '@/modules/cardio/components/CardioPanel'
import { useAuth } from '@/modules/auth/AuthContext'

export default function PortalCardioPage() {
  const { user } = useAuth()
  return (
    <>
      <h1 className="mb-4 font-display text-4xl font-bold uppercase leading-none">Cardio</h1>
      {user?.alumnoId && <CardioPanel alumnoId={user.alumnoId} />}
    </>
  )
}
