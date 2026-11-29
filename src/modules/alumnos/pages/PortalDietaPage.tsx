import { DietaPanel } from '@/modules/dietas/components/DietaPanel'
import { useAuth } from '@/modules/auth/AuthContext'

export default function PortalDietaPage() {
  const { user } = useAuth()
  return (
    <>
      <h1 className="mb-4 font-display text-4xl font-bold uppercase leading-none">Mi dieta</h1>
      {user?.alumnoId && <DietaPanel alumnoId={user.alumnoId} editable={false} />}
    </>
  )
}
