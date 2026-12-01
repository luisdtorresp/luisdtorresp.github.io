export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const form = await request.json();

    // Ignorar silenciosamente si un bot llena el campo oculto
    if (form.website && form.website.trim() !== "") {
      return Response.json({ ok: true });
    }

    const name = (form.name || "").trim();
    const email = (form.email || "").trim();
    const subject = (form.subject || "Nuevo contacto web").trim();
    const message = (form.message || "").trim();

    if (!name || !email.includes("@") || !message) {
      return Response.json(
        { error: "Completa nombre, correo válido y mensaje." },
        { status: 400 }
      );
    }

    // Llamada directa a la REST API de Cloudflare Email Sending
    const cfResponse = await fetch(
      "https://api.cloudflare.com/client/v4/accounts/3e3c095f83174c9efe5175a904e583ff/email/sending/send",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: "luisdtorresp@gmail.com",
          from: "contacto@luisdtorresp.com",
          reply_to: email,
          subject: `[Web] ${subject}`,
          text: `Nombre: ${name}\nCorreo: ${email}\n\nMensaje:\n${message}`,
          html: `
            <h3>Nuevo mensaje desde luisdtorresp.com</h3>
            <p><strong>Nombre:</strong> ${name}</p>
            <p><strong>Correo:</strong> ${email}</p>
            <p><strong>Mensaje:</strong></p>
            <p>${message.replace(/\n/g, "<br>")}</p>
          `,
        }),
      }
    );

    const result = await cfResponse.json();

    if (!cfResponse.ok || !result.success) {
      return Response.json(
        { error: "Error enviando el correo desde Cloudflare." },
        { status: 502 }
      );
    }

    return Response.json({ ok: true });
  } catch (err) {
    return Response.json(
      { error: "Error interno procesando el formulario." },
      { status: 500 }
    );
  }
}