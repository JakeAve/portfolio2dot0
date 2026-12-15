interface ResendEmail {
  from: string;
  to: string[];
  reply_to?: string;
  subject: string;
  html: string;
  attachments?: {
    filename: string;
    content: string;
    content_id: string;
  }[];
}

export function resendEmail(email: ResendEmail) {
  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${Deno.env.get("RESEND_KEY") as string}`,
    },
    body: JSON.stringify(email),
  });
}
