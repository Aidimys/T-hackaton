import { createAdminClient } from "@/lib/supabase/admin";
import { adoptionInput } from "@/lib/validation";

export async function POST(
  request: Request,
  context: RouteContext<"/api/animals/[id]/adopt">,
) {
  const { id: rawId } = await context.params;
  const animalId = Number(rawId);
  if (!Number.isSafeInteger(animalId) || animalId <= 0) {
    return Response.json({ error: "Питомец не найден." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  const parsed = adoptionInput.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Проверьте контактные данные.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { name, contact, contactType, message } = parsed.data;
  const validContact =
    contactType === "email"
      ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
      : /^[+\d\s().-]+$/.test(contact) &&
        contact.replace(/\D/g, "").length >= 7;
  if (!validContact) {
    return Response.json(
      { error: contactType === "email" ? "Введите корректную почту." : "Введите корректный телефон." },
      { status: 400 },
    );
  }

  try {
    const client = createAdminClient();
    const { error } = await client.from("adoption_requests").insert({
      animal_id: animalId,
      name,
      contact,
      message: message || null,
    });

    if (error) {
      if (error.code === "23503") {
        return Response.json({ error: "Питомец не найден." }, { status: 404 });
      }
      throw error;
    }

    return Response.json({ message: "Заявка отправлена." }, { status: 201 });
  } catch (error) {
    console.error("Unable to submit adoption request:", error);
    return Response.json(
      { error: "Не удалось отправить заявку. Попробуйте позже." },
      { status: 500 },
    );
  }
}
