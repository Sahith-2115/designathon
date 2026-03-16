import { Inngest } from "inngest"

export const inngest = new Inngest({
    id: "reentry",
    eventKey: process.env.INNGEST_EVENT_KEY
})
