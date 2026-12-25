import { useNavigate } from 'react-router-dom'
import { Button, EmptyState } from '@ledgr/ui'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <EmptyState fullHeight scene="lost" title="This page doesn’t exist" description="The link may be old, or the address has a typo."
      action={<Button onClick={() => navigate('/app')}>Go home</Button>} />
  )
}
