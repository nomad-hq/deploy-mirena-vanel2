import { createNomadClient } from "@nomad/sdk"

export const nomad = createNomadClient({
  projectId: "6bcc2d87-09c5-4eb0-a49c-ed24570cfd7f",
  baseUrl: "https://nomad.red",
})
