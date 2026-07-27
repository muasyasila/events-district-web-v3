'use client'

import { UserCog } from 'lucide-react'
import { ComingSoon } from '@/components/admin/ComingSoon'

export default function AdminUsersPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-light text-foreground">Users</h1>
        <p className="text-foreground/40 text-sm mt-1">Manage admin accounts and team roles</p>
      </div>
      <ComingSoon
        icon={UserCog}
        title="Team & roles management is on the way"
        description="Invite teammates, assign roles, and control access to the admin panel — right from here."
      />
    </div>
  )
}
