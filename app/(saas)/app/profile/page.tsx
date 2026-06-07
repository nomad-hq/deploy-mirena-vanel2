"use client"
import { NomadUserProfile } from "@nomad/sdk/react"

export default function ProfilePage() {
  return (
    <div className="min-h-screen bg-zinc-50 py-8">
      <div className="mx-auto max-w-4xl px-4">
        <NomadUserProfile projectId="6bcc2d87-09c5-4eb0-a49c-ed24570cfd7f" afterDeleteUrl="/" />
      </div>
    </div>
  )
}
